# GPA goal card check

Checks every figure on the goal card («هدفي وتحليل أدائي») against an independent calculation in exact fractions.

    python3 -m http.server 8765 &        # from the repository root
    node tools/gpa-check/gen.js          # 600 random students and goals, read from the page (English)
    python3 tools/gpa-check/verify.py    # must end with "failed cases 0"

Hours and the grade scale are copied into verify.py: update them there if the plan changes.
