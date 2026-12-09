#!/usr/bin/env python3
"""Calendar files behind the «Add to my calendar» buttons (data/ics/).

Run from the repository root after any change to an exam block in data/*-info.json or to data/plan.json:

    python3 tools/build-ics.py

It writes, in Arabic (-ar) and English (-en; the French site uses English):
  data/ics/<course>-exam-<lang>.ics  one event per course exam, with two reminders: the evening before at 21:00
                                     and one hour before the latest entry time
  data/ics/plan-<lang>.ics           every key date of the academic plan, plus the course exams. A phone that
                                     subscribes to it (webcal://) picks up later changes by itself.

Times are written in UTC (Riyadh is UTC+3 all year), so no time-zone block is needed. The output only changes
when the data changes, so rebuilding twice gives the same files.
"""
import datetime as dt
import glob
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'data', 'ics')
RIYADH = dt.timedelta(hours=3)
AR_DIGITS = str.maketrans('0123456789', '٠١٢٣٤٥٦٧٨٩')


def esc(s):
    return str(s).replace('\\', '\\\\').replace(';', '\\;').replace(',', '\\,').replace('\r\n', '\\n').replace('\n', '\\n')


def fold(line):
    """Fold a content line at 75 octets without splitting a UTF-8 character (RFC 5545 §3.1)."""
    raw = line.encode('utf-8')
    if len(raw) <= 75:
        return line
    parts, cur, size, limit = [], '', 0, 75
    for ch in line:
        n = len(ch.encode('utf-8'))
        if size + n > limit:
            parts.append(cur)
            cur, size, limit = '', 0, 74  # continuation lines start with a space
        cur += ch
        size += n
    parts.append(cur)
    return '\r\n '.join(parts)


def utc(date, hhmm):
    y, m, d = map(int, date.split('-'))
    h, mi = map(int, hhmm.split(':'))
    return (dt.datetime(y, m, d, h, mi) - RIYADH).strftime('%Y%m%dT%H%M%SZ')


def day(date, plus=0):
    y, m, d = map(int, date.split('-'))
    return (dt.date(y, m, d) + dt.timedelta(days=plus)).strftime('%Y%m%d')


def minutes(hhmm):
    h, m = map(int, hhmm.split(':'))
    return h * 60 + m


def calendar(name, events, stamp, refresh=False):
    lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ndu-courses//Course Library//AR', 'CALSCALE:GREGORIAN',
             'METHOD:PUBLISH', 'X-WR-CALNAME:' + esc(name), 'X-WR-TIMEZONE:Asia/Riyadh']
    if refresh:
        lines += ['REFRESH-INTERVAL;VALUE=DURATION:PT12H', 'X-PUBLISHED-TTL:PT12H']
    for e in events:
        lines += ['BEGIN:VEVENT', 'UID:' + e['uid'], 'DTSTAMP:' + stamp]
        if 'start' in e:
            lines += ['DTSTART:' + e['start'], 'DTEND:' + e['end']]
        else:
            lines += ['DTSTART;VALUE=DATE:' + e['day'], 'DTEND;VALUE=DATE:' + e['dayEnd'], 'TRANSP:TRANSPARENT']
        lines.append('SUMMARY:' + esc(e['title']))
        if e.get('place'):
            lines.append('LOCATION:' + esc(e['place']))
        if e.get('desc'):
            lines.append('DESCRIPTION:' + esc(e['desc']))
        for trig, text in e.get('alarms', []):
            lines += ['BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:' + trig, 'DESCRIPTION:' + esc(text), 'END:VALARM']
        lines.append('END:VEVENT')
    lines.append('END:VCALENDAR')
    return '\r\n'.join(fold(l) for l in lines) + '\r\n'


def exam_event(course, X, lang):
    ar = lang == 'ar'
    t = (lambda s: s.translate(AR_DIGITS)) if ar else (lambda s: s)
    name = course['ar'] if ar else course['en']
    title = ('اختبار مقرر ' + name) if ar else (name + ' exam')
    place = X['place']['ar' if ar else 'en']
    start = minutes(X['from'])
    # the evening before at 21:00, and one hour before the latest entry time
    eve = start + (24 * 60 - 21 * 60)
    early = start - minutes(X['entry']) + 60
    if ar:
        desc = ('من ' + t(X['from']) + ' إلى ' + t(X['to']) + ' صباحاً في ' + place + '. الدخول إلى القاعات قبل ' + t(X['entry']) + '.'
                + '\nالمصدر: ' + X['src']['ar'] + '.\nمن مكتبة المقررات، ماجستير العلوم العسكرية، الدورة (٥٣).')
        alarms = [('-PT%dH%02dM' % divmod(eve, 60), 'غداً ' + title + ' الساعة ' + t(X['from']) + ' صباحاً، والدخول قبل ' + t(X['entry']) + '.'),
                  ('-PT%dH%02dM' % divmod(early, 60), title + ': الدخول إلى القاعات قبل ' + t(X['entry']) + '.')]
    else:
        desc = (X['from'] + '–' + X['to'] + ' am, ' + place + '. Be in the hall by ' + X['entry'] + '.'
                + '\nSource: ' + X['src']['en'] + '.\nFrom the Course Library, Master of Military Sciences, Course 53.')
        alarms = [('-PT%dH%02dM' % divmod(eve, 60), 'Tomorrow: ' + title + ' at ' + X['from'] + ' am; be in the hall by ' + X['entry'] + '.'),
                  ('-PT%dH%02dM' % divmod(early, 60), title + ': be in the hall by ' + X['entry'] + '.')]
    return {'uid': '%s-exam-%s@ndu-courses' % (course['slug'], day(X['date'])), 'start': utc(X['date'], X['from']),
            'end': utc(X['date'], X['to']), 'title': title, 'place': place, 'desc': desc, 'alarms': alarms}


def main():
    plan = json.load(open(os.path.join(ROOT, 'data', 'plan.json'), encoding='utf-8'))
    courses = json.load(open(os.path.join(ROOT, 'data', 'courses.json'), encoding='utf-8'))['courses']
    by_slug = {c['slug']: c for c in courses if c.get('slug')}
    stamp = day(plan['updated']['date']) + 'T000000Z'
    os.makedirs(OUT, exist_ok=True)
    exams = []
    for f in sorted(glob.glob(os.path.join(ROOT, 'data', '*-info.json'))):
        slug = os.path.basename(f)[:-len('-info.json')]
        info = json.load(open(f, encoding='utf-8'))
        if info.get('exam') and slug in by_slug:
            exams.append((by_slug[slug], info['exam']))
    written = []
    for lang in ('ar', 'en'):
        ar = lang == 'ar'
        for c, X in exams:
            ev = exam_event(c, X, lang)
            path = os.path.join(OUT, '%s-exam-%s.ics' % (c['slug'], lang))
            open(path, 'w', encoding='utf-8', newline='').write(calendar(ev['title'], [ev], stamp))
            written.append(path)
        evs = []
        exam_days = {X['date'] for _, X in exams}
        for e in plan['events']:
            if e.get('date') in exam_days and e.get('type') == 'event' and ('اختبار' in e.get('ar', '')):
                continue  # the exam itself comes from the course file, with its time and reminders
            title = e['ar'] if ar else e['en']
            note = e.get('note', {}).get(lang) if e.get('note') else None
            desc = ('الأسبوع ' + str(e['w']).translate(AR_DIGITS) + ' · ' + e['dateH'].replace('/', ' / ').translate(AR_DIGITS) + 'هـ') if ar \
                else ('Week %d · %s AH' % (e['w'], e['dateH']))
            if note:
                desc += '\n' + note
            evs.append({'uid': 'plan-%s-%s-%s@ndu-courses' % (e['type'], day(e['date']), e.get('n', e['w'])), 'day': day(e['date']),
                        'dayEnd': day(e.get('to') or e['date'], 1), 'title': title, 'desc': desc})
        for c, X in exams:
            evs.append(exam_event(c, X, lang))
        evs.sort(key=lambda x: x.get('day') or x['start'][:8])
        name = 'مواعيد الدورة (٥٣) · ماجستير العلوم العسكرية' if ar else 'Course 53 key dates · Master of Military Sciences'
        path = os.path.join(OUT, 'plan-%s.ics' % lang)
        open(path, 'w', encoding='utf-8', newline='').write(calendar(name, evs, stamp, refresh=True))
        written.append(path)
    for p in written:
        print(os.path.relpath(p, ROOT))


if __name__ == '__main__':
    main()
