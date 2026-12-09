import json,sys
d=json.load(open('/home/user/i18n-work/fr.json',encoding='utf8'))
eng=open('/home/user/i18n-work/engine.js',encoding='utf8').read()
head=eng[:eng.index('(function ()')]
body=eng[eng.index('(function ()'):]
lines=',\n'.join('  '+json.dumps(k,ensure_ascii=False)+': '+json.dumps(v,ensure_ascii=False) for k,v in sorted(d.items(),key=lambda x:x[0].lower()))
open('/home/user/ndu-courses/js/i18n-fr.js','w',encoding='utf8').write(head+'window.NDU_FR = {\n'+lines+'\n};\n'+body)
print(len(d),'entries')
