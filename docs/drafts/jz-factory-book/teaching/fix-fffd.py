# Bundled scripts hold a literal U+FFFD inside a string; write it as a JS escape so publishing accepts them.
import sys
for p in sys.argv[1:]:
    s = open(p, encoding='utf-8').read()
    if '�' in s:
        open(p, 'w', encoding='utf-8').write(s.replace('�', '\\uFFFD'))
        print('escaped', p)
