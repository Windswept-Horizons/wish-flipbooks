# WiSH Flipbooks

Page-turning books for [Windswept Horizons](https://www.wish-rp.com). By WiSH Development | "Ad Astra Per Aspera!"

## Change a page

1. Export the new page as a portrait 8.5 x 11 image, 1700 x 2200 pixels, in WebP format.
2. Upload it over the old file in `books/newcomer/pages/`, keeping the same file name.
3. Replace `books/newcomer/WiSH-Newcomers-Guide.pdf` too, so the download matches.

The live book updates a few minutes after the change is committed.

## Add or remove a page

Edit the list in `books/newcomer/book.json`. The order in the list is the order in the book. Keep an even number of pages so the back cover closes on its own.

`links` are optional clickable areas. `x`, `y`, `w` and `h` are percentages of the page, measured from its top left corner.

## Add another book

Copy `books/newcomer` to a new folder, such as `books/maze`, change its pages and `book.json`, then open the site with `?book=maze` on the end.

## Page-turn sound

The `"sound"` line in a book's `book.json` names an MP3 in that book's folder. Remove the line and both the sound and its button disappear.

## Link to one page

Add `#page=5` to the address to open the book at page 5.

## Files

| Path | Purpose |
| --- | --- |
| `index.html` | The page players open |
| `css/flipbook.css` | Colors and layout |
| `js/flipbook.js` | Loads a book, fits it to the screen, runs the controls |
| `lib/` | StPageFlip 2.0.7 by Nodlik, MIT license |
| `assets/` | WiSH logo and mountain backdrop |
| `books/` | One folder per book |
| `VERSION_1.0.2.txt` | Shows the version at a glance |
