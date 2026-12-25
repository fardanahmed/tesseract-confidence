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

**5. On the faded pages, a small blur before reading helps more than anything about the score.** Measured on 25 December: faded and phone on two story pages and two pages of values, 1,600 words, clean on one of each, 800 words. The treatments come from [Tesseract's guide](https://tesseract-ocr.github.io/tessdoc/ImproveQuality.html) and from the answers to [a much read question](https://stackoverflow.com/questions/9480013). The list was written before the first result:

| Before reading | Faded | Phone picture | Clean | Faded: words not found | Faded: read where nothing is |
|---|---|---|---|---|---|
| nothing | 7.9 % | 97.7 % | 100.0 % | 412 | 4192 |
| 1.5 times as big | 3.9 % | 97.9 % | 100.0 % | 31 | 20310 |
| 1.5 times as big, sharpened | 5.8 % | 98.1 % | 100.0 % | 21 | 17387 |
| contrast stretched | 7.8 % | 97.6 % | 100.0 % | 424 | 4186 |
| Gaussian blur | 99.1 % | 98.6 % | 100.0 % | 1 | 1 |
| median blur | 92.8 % | 97.3 % | 99.4 % | 18 | 52 |
| bilateral filter | 99.2 % | 98.6 % | 100.0 % | 0 | 0 |
| denoised | 97.9 % | 98.3 % | 100.0 % | 0 | 0 |
| black and white | 1.1 % | 95.0 % | 99.6 % | 454 | 4420 |
| Gaussian blur, black and white | 98.4 % | 95.3 % | 99.5 % | 0 | 0 |
| median blur, black and white | 91.8 % | 93.6 % | 97.4 % | 15 | 49 |
| bilateral filter, black and white | 98.4 % | 95.0 % | 99.8 % | 0 | 0 |
| Gaussian blur, black and white by area | 18.2 % | 38.6 % | 99.6 % | 231 | 5115 |
| Tesseract's setting thresholding_method=2 | 69.5 % | 97.9 % | 100.0 % | 4 | 9 |

One page of 500 words with other grain. The first number is the spread of the grain (standard deviation, out of 255), ink and paper are 68 apart. Blur 13 and the stronger denoising were added after I had seen the other columns:

| Grain | Untouched | Blur 5 | Blur 9 | Blur 13 | Bilateral | Pillow, radius 1 | Denoised, h=40 |
|---|---|---|---|---|---|---|---|
| none | 500 | 500 | 493 | 488 | 500 | 500 | 281 |
| 6, one pixel wide | 500 | 500 | 495 | 488 | 500 | 500 | 276 |
| 12, one pixel wide | 487 | 500 | 496 | 487 | 500 | 500 | 274 |
| 18, one pixel wide | 78 | 498 | 493 | 476 | 496 | 497 | 237 |
| 30, one pixel wide | 36 | 394 | 418 | 375 | 378 | 380 | 168 |
| 6, two pixels wide | 500 | 499 | 494 | 482 | 499 | 499 | 269 |
| 18, two pixels wide | 59 | 174 | 307 | 239 | 321 | 201 | 179 |
| 6, three pixels wide | 496 | 499 | 491 | 477 | 496 | 499 | 247 |
| 18, three pixels wide | 12 | 46 | 42 | 25 | 66 | 42 | 105 |

[faded/](faded) has the scripts and all results. The advice to sharpen gives numbers for GIMP; I used them in OpenCV, which may count the radius in another way.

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

cd faded         # result 5, after run.js
pip install -r requirements.txt
python fix.py    # treats the pages
node read.js     # reads them, about 25 minutes, most of it for the grainy ones
node limits.js   # other grain
```

A second run gave the same `results.json`, byte for byte. In `faded/results.json` everything but the seconds is the same.

## Limits

- The pages are drawn by a program. Nobody wrote by hand and nothing was printed or scanned. Your numbers will differ, the ceiling won't.
- One line of text after another, no tables or forms. The values stand in running lines.
- Tesseract is not made for handwriting. The handwriting font is here to see what the number does when reading gets hard.
- In results 1 to 4 nothing was cleaned up before reading. Result 5 is about that.
- The grain is made by a program too: a new value for every pixel, or for every 2 x 2 or 3 x 3 pixels. A real scan also has shadows, folds and stains. I didn't measure those.

AI tools helped me write the code and this text. The code is under the MIT License.
