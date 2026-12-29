# Κουίζ με τον Μπομπ / Bob's Quiz Night

Κουίζ παρέας για πολλά κινητά στο ίδιο Wi-Fi. Αυτή είναι η **δοκιμαστική έκδοση σύνδεσης**: χωρίς διαφημίσεις, αγορές, σαμποτάζ ή τελικά γραφικά.

- `www/engine.js`: το παιχνίδι και οι βαθμοί (τρέχει μόνο στο κινητό του host)
- `www/client.js`: η γραμμή κάθε παίκτη και η αυτόματη επανασύνδεση
- `www/app.js`, `www/index.html`: οι οθόνες
- `www/questions.js`: 10 ερωτήσεις, καθεμία με την πηγή της
- `android/.../LanCore.java`, `LanPlugin.java` και `ios/App/App/SceneDelegate.swift`: το τοπικό δίκτυο
- `npm test`: τα τεστ (το `browser.test.js` θέλει Chrome, Java και τη μεταβλητή `QUIZ_CP`)
