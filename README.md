# Kontigna Bible

Kontigna Bible is a small, browser-based Bible reader. It includes a searchable book list, chapter navigation, verse search, adjustable text size, and a dark layout for desktop and mobile screens.

The reader is a static website built with HTML, CSS, and JavaScript. It has no package installation or build step.

## Run the reader

1. Download or clone this repository.
2. Open `index.html` in a modern web browser.

You can also serve the project with any static web host, such as GitHub Pages or Netlify. Publish the repository root so the `data` folder stays next to `index.html`.

## Content status

The book catalog lists the 27 New Testament books and their chapter counts. Matthew chapters 1–3 are currently included. Other chapters appear as coming soon until their text is added.

## Project files

- `index.html` provides the page structure and loads the data files.
- `style.css` contains the responsive dark theme and layout.
- `app.js` handles navigation, searching, and display settings.
- `data/books.json` is the book catalog, including chapter counts and available chapters.
- `data/books.js` exposes the catalog to the reader.
- `data/mat.json` and `data/mat.js` contain the available Matthew text. The browser loads the JavaScript file.
- `mat.txt` is the source text used to generate Matthew data.
- `convert.py` converts a book text file into JSON and JavaScript data files and updates the catalog.

## Convert book text

Python 3 is required to run the converter. The source file should be UTF-8 text. Put each chapter number on its own line. Write verses with their verse number at the start, and put section headings on their own lines.

For example, to regenerate Matthew from `mat.txt`, run this command from the project folder:

```sh
python convert.py mat.txt mat
```

The converter writes `data/mat.json` and `data/mat.js`, updates the `available` chapter list in `data/books.json`, and regenerates `data/books.js`. It also prints each chapter's verse count and whether the numbering is consecutive.

For another book, use its ID from `data/books.json` as the second argument and provide a source text file containing all chapters for that book:

```sh
python convert.py mrk.txt mrk
```

Add any section heading text to the `H` set in `convert.py` so the converter recognizes it as a heading. To make a newly added book's text available in the reader, add its generated script to `index.html` before `app.js`. For example:

```html
<script src="data/mrk.js"></script>
```
