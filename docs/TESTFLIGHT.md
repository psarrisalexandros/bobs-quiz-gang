# Η Παρέα του Μπομπ στο TestFlight

Η υπογραφή γίνεται στο αποθετήριο `bobs-house-defense`, που έχει ήδη τα κλειδιά της Apple: Actions > **Other iOS apps to TestFlight**.

1. `prepare`: φτιάχνει στην Apple το App ID `com.bobsquizgang.game` και το App Store profile.
2. App Store Connect > Apps > + > New App (γίνεται μόνο από τη σελίδα):
   - Platform: iOS
   - Name: `Bob's Quiz Gang`
   - Primary language: English (U.S.)
   - Bundle ID: `com.bobsquizgang.game`
   - SKU: `bobsquizgang1`
   - Μετά, App Information > προσθήκη Greek με όνομα `Η Παρέα του Μπομπ`
3. `upload`: χτίζει, υπογράφει και ανεβάζει ένα συγκεκριμένο commit αυτού του αποθετηρίου.
4. TestFlight > Internal Testing > ομάδα με τον κάτοχο του λογαριασμού. Δεν χρειάζεται έλεγχος της Apple.
   Για φίλους με iPhone χρειάζεται External Testing, και εκεί η Apple ελέγχει την πρώτη έκδοση.

Το bundle ID δεν αλλάζει μετά το πρώτο ανέβασμα.
Δοκιμές που γίνονται μόνο σε πραγματικά κινητά: άδεια τοπικού δικτύου, αυτόματη εύρεση παιχνιδιού, κάμερα για το QR, κλείδωμα οθόνης, iPhone μαζί με Android.
