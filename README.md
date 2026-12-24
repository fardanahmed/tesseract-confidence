# Can you trust Tesseract's confidence?

Tesseract gives every word it reads a number from 0 to 100. People use it to decide what a person should check. I wanted to know what the number is worth, so I made 32 pages, let Tesseract read them and compared 12,800 words with what was really there.

## Result, 24 December 2026

**1. The number has a ceiling, and it depends on the word.** Nothing scored above 97.0. A code like `CZ-97993` never got above 93.0, on a perfectly clean page and read right. If you send everything under 95 to a person, they check every code you have:

| Clean print, read right | Words | Middle | Highest | Under 95 |
|---|---|---|---|---|
| word from a story | 1998 | 96.6 | 97.0 | 7 % |
| date, `24/09/2021` | 240 | 96.5 | 96.9 | 3 % |
| time, `10:41` | 240 | 96.5 | 97.0 | 4 % |
| number, `3588` | 240 | 96.7 | 97.0 | 3 % |
| amount, `1,791.93` | 240 | 93.3 | 97.0 | 92 % |
| code, `CZ-97993` | 240 | 91.3 | 93.0 | 100 % |

It is a rule in the source, not a doubt about the picture. [Every letter gets a fixed 0.085 taken off, and in a word that is in no list the result counts 2.25 times](https://github.com/tesseract-ocr/tesseract/blob/5.5.1/src/lstm/lstmrecognizer.cpp#L45-L48). That is [multiplied by 7](https://github.com/tesseract-ocr/tesseract/blob/5.5.1/src/ccmain/linerec.cpp#L33) and then [by 5](https://github.com/tesseract-ocr/tesseract/blob/5.5.1/src/ccmain/ltrresultiterator.cpp#L141), and the least sure letter counts for the whole word. With no doubt at all that gives 100 - 0.085 x 7 x 5 = 97.0 for a known word and 100 - 0.085 x 2.25 x 7 x 5 = 93.3 for an unknown one. The measured maximum fits both.

**2. The same number means something else on another page.** How often a word was right, by confidence:

| Confidence | clean print | phone picture | handwriting font | faded print |
|---|---|---|---|---|
| 96 to 97 | 100 % | 99.9 % | 99.8 % | 96 % |
| 95 to 96 | 100 % | 99.6 % | 99 % | 80 % |
| 93 to 95 | 100 % | 99 % | 92 % | 78 % |
| 90 to 93 | 100 % | 99 % | 89 % | 66 % |
| 85 to 90 | 100 % | 95 % | 86 % | 69 % |
| 80 to 85 | 100 % | 87 % | 68 % | 52 % |

**3. A word that is not found has no number.** On the faded pages 727 of 3,200 words are missing from the answer. In their place are 8,100 bits of text where there is nothing on the page. No line on the confidence shows you the missing ones.

**4. A look at the form of the value finds what the number misses.** `10:4]` is not a time. In the handwriting font 294 of 1,200 values were read wrong, and 203 of those can't be a date, time, amount, code or number at all:

| A person checks | They look at | Mistakes left | With the form check: look at | Mistakes left |
|---|---|---|---|---|
| under 80 | 37 % | 82 | 41 % | 30 |
| under 90 | 57 % | 27 | 59 % | 14 |
| under 95 | 84 % | 1 | 84 % | 1 |

What is left are values that could be real: 14:10 read as 16:10, 6850 as 6350.

So: set the line on your own pages, one for each kind of field, check the form first, and count the words.

## How it was done

- Four pages of a story (Sherlock Holmes, public domain) and four of made-up values, each drawn in four ways: clean print, blurred and grainy like a phone picture, grey on grey, and in a handwriting font. A4 at 200 dots per inch. I chose the four ways before I saw a result.
- Read with [tesseract.js](https://github.com/naptha/tesseract.js) 7.0.0 (Tesseract 5.1.0-288, LSTM, English, default settings). The three constants are the same in Tesseract 5.1.0, 5.5.1 and main.
- A word is right when every character is the same. Straight and curly quotes count as equal.
- The browser knows where each word stands on the page, so each piece Tesseract finds is matched by place, not by guessing from the text. Several pieces of one word are joined, and the lowest number counts.

```bash
npm ci
npx playwright install chromium
node run.js      # draws and reads the pages, about four minutes, writes results.json
node report.js   # all tables
npm test
```

A second run gave the same `results.json`, byte for byte.

## Limits

- The pages are drawn by a program. Nobody wrote by hand and nothing was printed or scanned. Your numbers will differ, the ceiling won't.
- One line of text after another, no tables or forms. The values stand in running lines.
- Tesseract is not made for handwriting. The handwriting font is here to see what the number does when reading gets hard.
- Nothing was cleaned up before reading. I didn't measure how much that would help on the faded pages.

AI tools helped me write the code and this text. The code is under the MIT License.
