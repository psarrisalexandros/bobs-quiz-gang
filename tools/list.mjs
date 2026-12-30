/* node tools/list.mjs > questions.md: every question with its answer and its source, to read through */
import { QUESTIONS } from '../www/questions.js';
const L = ['', 'Εύκολη', 'Μέτρια', 'Δύσκολη']; let n = 0;
let o = `# Οι ${QUESTIONS.length} ερωτήσεις του «Η Παρέα του Μπομπ»\n\nΗ σωστή απάντηση είναι με έντονα γράμματα. Κάθε απάντηση ελέγχθηκε με τη σελίδα της πηγής της.\n\nΚανόνας: καμία ερώτηση, λάθος απάντηση ή αστείο δεν προσβάλλει θρησκεία ή κοινωνική ομάδα.\n`;
for (const c of [...new Set(QUESTIONS.map(q => q.category.el))]) { o += `\n## ${c}\n\n`; for (const q of QUESTIONS.filter(q => q.category.el === c).sort((a, b) => a.difficulty - b.difficulty)) o += `${++n}. (${L[q.difficulty]}) ${q.text.el} ${q.options.el.map((x, i) => i === q.correct ? `**${x}**` : x).join(' / ')} [πηγή](${q.source})\n`; }
console.log(o);
