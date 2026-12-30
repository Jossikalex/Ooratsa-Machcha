# Kontigna Bible (web)

## Run
Unzip the folder, then double-click index.html.
To put it online, upload this folder to Netlify.

## Add chapters
1. In mat.txt, add the chapter number on its own line, then its verses (each starting with its number).
2. Put any new section heading in the H list in convert.py.
3. Run: python convert.py mat.txt mat
   It checks each chapter and prints: chapter, verse count, True if no verse number is missing.

For a new book, also add <script src="data/ID.js"></script> to index.html before app.js.

For another book use its id from data/books.json, e.g. python convert.py mrk.txt mrk
Keep all of a book's chapters in the same text file.
