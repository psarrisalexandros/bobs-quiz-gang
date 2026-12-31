/* node demo/build.mjs <out folder>: the same screens as the app, as a page for a browser */
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const www = new URL('../www/', import.meta.url).pathname, out = process.argv[2];
for (const d of ['lib', 'lang']) mkdirSync(`${out}/${d}`, { recursive: true });
for (const f of ['app.js', 'client.js', 'engine.js', 'questions.js', 'kit.js', 'items.js', 'big.js', 'dirt.js', 'characters.js', 'house.js', 'climb.js', 'scenes.js', 'fx.js', 'icons.js', 'i18n.js', 'music.js', 'lang/el.js', 'style.css', 'fonts.css']) cpSync(www + f, `${out}/${f}`);
writeFileSync(out + '/players.js', readFileSync(new URL('players.js', import.meta.url), 'utf8').replaceAll('../www/', './'));
writeFileSync(out + '/index.html', readFileSync(www + 'index.html', 'utf8')
  .replace('<title>Bob’s Quiz Gang', '<title>Η Παρέα του Μπομπ')
  .replace('</title>', '</title>\n<meta name="claude:search" content="A trivia quiz to try alone in the browser, in Greek or English. The player picks a funny character and answers ten questions with four choices, voting on the category now and then, against three made-up players; faster right answers earn more points, every point takes a climber higher up a wall with ten numbered floors, towards the cup, and players throw things at the screens of the others that have to be tapped away. Cartoon neighbours, short comic breaks and a party on the roof for the winner. Purple mobile layout. A button cuts the connection for 8 seconds to show that the score survives.">')
  .replace(/<script src="lib\/[^>]+><\/script>\n/g, '')
  .replace('<script type="module" src="app.js">', '<script type="module" src="players.js"></script>\n<script type="module" src="app.js">'));
