# CMLI Pop Quiz

A phone-first pop-quiz site for the Landscape Institute CMLI (P2C) exam. Static files only – works offline once loaded, no accounts, progress stays on your phone.

* **Pop quiz** – multiple choice / true-false, one tap per answer, instant explanation with the module it came from.
* **Flashcards** – recall the answer, reveal, self-mark.
* **Viva drill** – 460+ past viva questions; think aloud with a timer, then see the closest notes from the bank.
* **Syllabus coverage** – every P2C learning objective (1A–6D) with question count and your mastery; tap one to drill it.
* Spaced repetition lite: questions you miss come back sooner; ones you keep getting right fade out.
* England only (Scotland/Wales/NI variants deliberately left out).

Content comes from the 2022 LLED notes (modules 01–09B, CDM / planning / QQ workshops, contract case studies, question bank, syllabus overlaps) and P2C Syllabus v6.1. Cards tagged **Beyond the 2022 notes** flag places where the law/policy has moved on since the slides were written – learn the notes answer for the exam, but know the update.

## Run it

```
python3 -m http.server 8000     # then open http://localhost:8000
```

## Put it on your phone

**Option A – GitHub Pages** (needs a public repo, or a paid GitHub plan for private repos): Settings → Pages → *Deploy from a branch* → `main` / `/ (root)`. Open the URL on your phone → Share → *Add to Home Screen*.

**Option B – no hosting**: send `cmli-quiz-single.html` to your phone (AirDrop / email / Drive) and open it. Everything is inside that one file. (Regenerate it with `python3 tools/build_single.py` after editing questions.)

## Editing questions

Questions live in `data/qb-*.js` as one-liners:

```js
mc("04", "2B", "Question?", "right answer", ["wrong 1", "wrong 2", "wrong 3"], "Explanation");
tf("04", "2B", "Statement.", true, "Explanation");
fc("04", "2B", "Open question?", "Model answer");
```

`"04"` is the module, `"2B"` the syllabus objective. After changing anything, bump `VERSION` in `sw.js` so installed copies refresh, and re-run `tools/build_single.py`.

`data/viva.js` is generated from the Questionbank text by `tools/gen_viva.py`.
