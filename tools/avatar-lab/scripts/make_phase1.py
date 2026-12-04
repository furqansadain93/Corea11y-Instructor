import json, sys
repo = sys.argv[1]
d = json.load(open(f'{repo}/library/dictionary.json'))
by = {s['id']: s for s in d['signs']}
CATS = {
 'greetings & courtesy': 'HELLO THANK-YOU WELCOME EXCUSE RESPECT GOOD MORNING EVENING NIGHT',
 'people & pronouns': 'I ME MY YOU YOUR WE US OUR IT THAT OWN PEOPLE MAN WOMAN BOY GIRL FRIEND NEIGHBORS NAME',
 'family': 'FAMILY MOTHER FATHER BROTHER SISTER SON DAUGHTER HUSBAND WIFE GRANDFATHER-MATERNAL GRANDFATHER-PATERNAL GRANDMOTHER-MATERNAL GRANDMOTHER-PATERNAL AUNT-KHALA AUNT-PHUPPI AUNT-MMANI AUNT UNCLE-CHACHA UNCLE-MAAMOO UNCLE-KHALU UNCLE-PHUPHA RELATIVE SISTER-IN-LAW-BHABI BABY CHILD PARENTS',
 'actions': 'GO COME CAME WENT LIKE WANT PLAY SEE DO MAKE GIVE HELP WORK WAIT WALK WAKE FIND SEARCH TRY START COMPLETE USE FORGIVE RELAX HURRY BREAK CLOSE EXERCISE HAVE WILL WAS',
 'questions & grammar': 'WHAT WHEN WHO HOW WHERE NO QUESTION-MARK AND WITH FROM FOR TO IN ALL VERY AGAIN NOW RIGHT-NOW HERE THERE TRUE WRONG RIGHT NEW FIRST LAST NEXT',
 'time': 'TODAY TOMORROW DAY-AFTER-TOMORROW DAY NOON TIME MINUTE WEEK MONTH YEAR LETTER-M-DOUBLE LETTER-T-DOUBLE LETTER-W-DOUBLE THURSDAY FRIDAY SATURDAY SUNDAY BEFORE ALWAYS HOLIDAY BIRTHDAY AGE',
 'feelings & describing': 'HAPPINESS UNHAPPY ANGRY UPSET WORRY CALM LAZY BUSY FUN DIFFICULT EASY BEAUTIFUL HOT COLD QUICK FAR NEAR',
 'food & drink': 'BREAD ROTI NAAN RICE EGG MILK TEA JUICE SUGAR SALT YOGURT CHICKEN-MEAT FISH FRUIT VEGETABLES APPLE BANANA MANGO ORANGE POTATO TOMATO CAKE ICECREAM SWEETS THIRST',
 'health & safety': 'DOCTOR HOSPITAL MEDICINE ILL UNWELL ACHE PATIENT AMBULANCE EMERGENCY WEAK SAFE POLICE-MAN WASHROOM TROUBLE',
 'school': 'SCHOOL TEACHER STUDENT CLASSROOM BOOK NOTEBOOK PEN PENCIL ERASER BAG EXAMINATION PASS FAIL RESULT LIBRARY ENGLISH URDU UNIFORM WORD STORY SPORTS PLAYGROUND',
 'places & transport': 'HOUSE MARKET SHOP MOSQUE PARK ROAD CITY LETTER-P-DOUBLE BUS CAR RICKSHAW TRAIN MOTORCYCLE',
 'colours & numbers': 'COLOR RED BLUE YELLOW WHITE BLACK PINK BROWN NO-GREEN 1 LETTER-V-SINGLE LETTER-W-SINGLE 4 5 6 7 8 9 10 100',
 'weather & nature': 'WEATHER RAIN SUN TREE FLOWER CAT DOG',
}
# words to record (not in the dictionary at all, or placeholder only)
RECORD = {
 'greetings & courtesy': 'sorry|please|yes|ok|goodbye',
 'actions': 'need|eat|drink|sleep|know|understand|learn|read|write|sit|stop|buy|live|study|love|think|say|tell|ask|bring|take|wash',
 'questions & grammar': 'why|which|how many',
 'feelings & describing': 'hungry|tired|bad|big|small|sad (check UNHAPPY)|fine (I am fine; not PENALTY)',
 'food & drink': 'food|water',
 'health & safety': 'pain in body parts (head, stomach)|fever',
 'time': 'yesterday|monday-wednesday (confirm letter signs)',
 'colours & numbers': '2 and 3 (confirm V/W handshapes)|green (dataset shares the NOT sign: confirm)',
 'places & transport': 'home (HOUSE?)',
}
out, missing = [], []
for cat, ids in CATS.items():
  for i in ids.split():
    if i == 'NO-GREEN': continue
    s = by.get(i)
    if not s: missing.append(i); continue
    real = bool(s.get('file'))
    out.append({'id': i, 'category': cat, 'words': s['words'],
      'have': 'dataset motion' if real else 'placeholder (record)',
      'source': s.get('source', 'placeholder'), 'video': s.get('sltLabel'),
      'status': 'todo'})
print('missing ids', missing, file=sys.stderr)
rec = [{'category': c, 'word': w, 'status': 'to record'} for c, ws in RECORD.items() for w in ws.split('|')]
n_real = sum(o['have']=='dataset motion' for o in out)
doc = {
 'format': 'corea11y-phase1', 'version': 1,
 'note': 'Phase 1 MVP vocabulary: daily life. A sign is done only when the Deaf tester passes it on the avatar (see docs/PHASE1.md). status: todo | fixing | passed | dropped.',
 'counts': {'signs': len(out), 'fromDataset': n_real, 'placeholders': len(out)-n_real, 'toRecord': len(rec)},
 'signs': out, 'toRecord': rec}
json.dump(doc, open(sys.argv[2], 'w'), ensure_ascii=False, indent=1)
print(doc['counts'], file=sys.stderr)
