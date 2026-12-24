# Lochfrass! – High-Level-Konzept

## Die Idee in einem Satz
Ein lebendiges Loch frisst sich in zwei Minuten vom Mauseloch zum Riesenschlund durch eine Comic-Welt. Am Ende versinkt der Endboss.

## Leitlinien
1. **Kurz und gleichmäßig:** Runden von 2 Minuten, neun Stufen, die alle ähnlich lange dauern. Rund alle zehn Sekunden kommt etwas Neues dazu, und das Finale liegt wirklich am Ende.
2. **Sofort lesbar:** Du siehst jederzeit, wer Beute ist und wer gefährlich ist. Was schon ins Loch passt, findest du selbst heraus.
3. **Jedes Schlucken fühlt sich gut an:** Plopp, Pulsen, Staubwolke, Wackeln, Dinge kippen und purzeln hinein.
4. **Für die Familie gebaut:** werbefrei, kostenlos, iPad, eigene Profile für jeden Spieler.

## Spielmodi
| Modus | Ziel | Gegner | Wer gefressen wird … | Sterne (je 3) |
|---|---|---|---|---|
| **Klassik** | die meisten Punkte nach 2:00 | 3–4 KI-Löcher | ist nach 3 s wieder dabei, eine Stufe kleiner (auf Schwer zwei) | Punkte-Schwellen, je Schwierigkeit |
| **Solo** | möglichst viel % der Welt in 2:00 | keine | – | %-Schwellen |
| **Battle** | als letztes Loch übrig bleiben (bei Zeitablauf gewinnen die meisten Punkte) | 3–4 KI-Löcher, jagen früh | ist raus | Top 2 / Sieg / Sieg mit 2 eigenen Kills |

Die Schwierigkeit (Leicht / Normal / Schwer) gilt für Klassik und Battle. Die Gegner starten langsam und werden über die Runde schneller und schlauer.
Auf Normal und Schwer ist einer der Gegner dein Rivale: Er bleibt dir fast die ganze Runde ein paar Sekunden voraus und jagt dich ab und zu. Im Finale ziehst du an ihm vorbei. Alle anderen wachsen langsamer weiter, sobald sie größer sind als du.
Jede Runde beginnt an einer anderen Stelle der Welt.

## Ablauf einer Runde (Vorstadt, Durchschnittsspieler)
| Zeit | Stufe | Du frisst jetzt auch … |
|---|---|---|
| 0:00 | 1 Mauseloch | Kleinkram, Laternen, Menschen |
| ~0:15 | 2 Gully | Bänke, kleine Büsche |
| ~0:28 | 3 Kaninchenbau | große Büsche |
| ~0:39 | 4 Schlagloch | Autos |
| ~0:53 | 5 Krater | Bäume, Busse |
| ~1:06 | 6 Schacht | Brunnen, Gartenhäuser |
| ~1:16 | 7 Schlund | Häuser |
| ~1:27 | 8 Abgrund | große Häuser |
| ~1:41 | 9 Schwarzes Loch | den Endboss (geschluckt nach etwa 1:52) |

Als Messlatte dient der Autopilot im Tempo eines Durchschnittsspielers. Die anderen Welten liegen in derselben Größenordnung (Endboss nach etwa 1:46–1:54). Wer zurückliegt, wächst pro Bissen etwas schneller, damit auch Jüngere zu den großen Häusern kommen. Die genauen Werte stehen in `PLAN.md`.

## Bewegung und Physik
- **Lochtempo:** Ein kleines Loch fährt etwa 5,5 Einheiten pro Sekunde, ein großes etwa 13. Die Kamera zoomt mit der Größe heraus.
- **Echte Physik:** Was hineinpasst, wird in Lochnähe beweglich, kippt über die Kante und rutscht hinein. Was noch zu groß ist, bleibt stehen und neigt sich nur zum Loch, umso stärker, je näher es am Hineinpassen ist. Nichts springt oder fliegt durch die Gegend.
- **Etagen-Häuser:** Häuser haben 1–3 Etagen, Hotels und Wohnblöcke mehr. Ein Haus bleibt ganz stehen, bis es passt. Dann bricht Etage für Etage ab und fällt ins Loch.
- **Endboss:** wackelt, solange das Loch zu klein ist. Passt er hinein, versinkt er senkrecht wie ein Pfahl.
- **Verkehr:** Autos, Traktoren, Buggys, Rover und Bimmelbahnen fahren auf ihrer Spur, halten Abstand, warten an roten Ampeln und beachten an Kreuzungen die Vorfahrt. Leute und Tiere gehen um Hindernisse herum. So kommt ständig Futter vorbei.
- **Die Welt bemerkt dich:** Leute und Tiere erschrecken und rennen ein Stück weg, Autos bremsen und hupen.

## Feedback
- **Das Loch lebt:** Es ist ein Maul mit Augen, Zähnen und Zunge. Es schaut nach dem nächsten Bissen, reckt sich danach, kaut mit vollen Backen, leckt sich die Lippen, rülpst nach Riesenbissen und bekommt Angst, wenn ein größeres Loch kommt.
- **Hunger:** Findet es ein paar Sekunden nichts, angelt es sich Kleinkram mit der Zunge. So entsteht auch für Anfänger keine lange Pause.
- **Loch frisst Loch:** Das kleinere rutscht mit großen Augen hinein und wird gekaut. Wirst du selbst gefressen, bleibt die Kamera beim Fresser, bis du wieder auftauchst.
- **XP-Leiste:** Stufe und XP bis zur nächsten Stufe. Beim Aufstieg erscheint „Stufe N!“ und was jetzt hineinpasst, und alles Neue in der Nähe hüpft einmal hoch.
- **Beute oder Gefahr:** Gegnernamen grün = kannst du fressen, rot = kann dich fressen. Ist ein Gegner in der Nähe außerhalb des Bildes, schaut sein Gesicht in derselben Farbe vom Bildrand herein.
- **Belohnungen:** Punkte für jede neue Stufe und für ein Viertel, die Hälfte, drei Viertel und die ganze Welt.
- **Krone:** schwebt über dem führenden Loch und steht in der Rangliste.
- **Kill-Meldungen:** oben rechts unter der Rangliste, zum Beispiel „Mampf hat Krümel geschluckt“. Zwei Kills in 4 Sekunden gelten als Doppel-Kill und bringen +50.
- **Combo:** Wer schnell hintereinander frisst, bekommt x2 bis x5 auf die Punkte. Krümel zählen für ein großes Loch nicht mit, und je höher die Combo, desto schneller muss der nächste Bissen kommen. Ein Balken zeigt die Zeit. Die XP bleiben davon unberührt, damit das Wachstum fair bleibt.
- **Punkte am Loch:** Krümel erscheinen gesammelt als eine Zahl, ein großer Bissen bekommt eine eigene große.
- **Schluck-Effekte:** Das Loch pulst, große Objekte hinterlassen Staubwolken, bei Häusern, Kills und dem Endboss wackelt die Kamera.
- **Sound:** wird im Browser erzeugt, es gibt keine Audio-Dateien. Plopp je nach Größe und Art (Mensch, Tier, Blech, Laub), Rums bei Großem, Rülpser nach Riesenbissen, Fanfare beim Stufenaufstieg, Combo-Töne, Countdown in den letzten 10 Sekunden, Schluss-Jingle. Mit Ton-Knopf zum Ausschalten.
- **Freie Sicht:** Ein Haus, das dein Loch verdecken würde, wird durchsichtig, solange es steht.
- **Start:** „Los!“, und wer noch keine zwei Runden gespielt hat, bekommt gezeigt, wie man lenkt.
- **Finale:** Bei „Zeit um!“ halten die Löcher an. Was gerade fällt, zählt noch, auch ein Endboss, der schon versinkt.
- **Rundenende:** Podest mit Platz 1–3 und Krone, Sterne, die nacheinander aufploppen, gesammelte Punkte, neu freigeschaltete Skins und Avatare, zwei nächste Ziele mit Balken, Knöpfe „Nochmal“ und „Menü“. Konfetti gibt es für einen Sieg, drei Sterne oder etwas Freigeschaltetes.

## Fortschritt
- **Profile:** Beim Start fragt das Spiel „Wer spielt?“. Jeder Spieler hat eigene Punkte, Sterne und sein eigenes Loch.
- **Punkte:** Jede Runde zählt auf das Punktekonto des Spielers.
- **Sterne pro Welt:** Klassik 3 × 3, Battle 3 × 3, Solo 3. Das sind 21 pro Welt.
- **Skins:** ab 0 / 1 / 4 / 9 / 17 / 30 / 50 Sternen.
- **Avatare:** 10 Loch-Avatare mit eigener Deko am Rand, freigespielt über Punkte: Dino, Hai, Frosch, Krake, Drache, Monster, Roboter, UFO, Vulkan, Schwarzes Loch.
- **5 Welten** mit je eigenem Endboss: Vorstadt (Riesenturm), Sonnenbucht (Leuchtturm), Bauernhof (Windmühle), Rummelplatz (Freifallturm), Mondbasis (Rakete). Alle sind von Anfang an spielbar.

## Bildschirm (iPad)
- **oben links:** Ton-Knopf, Pause-Knopf, Zeit, Punkte (im Solo zusätzlich % der Welt), XP-Leiste, Endboss-Leiste
- **oben Mitte:** die Combo mit Zeitbalken
- **oben rechts:** Rangliste mit Krone, darunter Kill-Meldungen
- **überall:** Daumen-Joystick (Finger auflegen und ziehen). Mit einem zweiten Finger lassen sich dabei die Knöpfe drücken
- **Pause:** mit dem Knopf oder von selbst, wenn die App in den Hintergrund geht
- **Menü:** Bilder der fünf Welten, Modus, Schwierigkeit und Sterne auf einen Blick

## Technik
`index.html` plus JS-Module, Three.js und die Physik-Engine Rapier (liegen beide im Ordner `vendor/`), Web Audio, localStorage, Hosting auf GitHub Pages. Nach dem ersten Start läuft das Spiel auch ohne Internet. Laufende Kosten: 0 €.

Module: `main.js` (Spielablauf, Kamera, Menüs), `render.js` (Zeichnen, Licht, Schatten, Konturlinien), `loch.js` (das Loch mit Erdschichten und elastischem Rand), `mund.js` (Lippen, Zähne, Zunge, Kauen), `gesicht.js` (Augen), `effekte.js` (Staubwolken, Welle beim Stufenaufstieg), `leben.js` (Leute, Tiere und Verkehr), `physics.js`, `kit.js` (Baukasten: Häuser mit Fenster-, Laden- und Ziegel-Texturen, Bäume, Leute, Boden-Texturen …), `props.js` (Details: Garten, Spielplatz, Café, Ampel, Bushaltestelle, Lieferwagen, Bus, Hund, Boden-Schmuck), `avatars.js`, `kamera.js` (Kamera-Regler, nur mit `?kamera`), `world-<id>.js` (je eine Welt). Dazu `sw.js` (Offline-Helfer) und `bilder/` (Bilder der Welten für Menü und Weltwechsel).

## Bewusst weggelassen
- **Echter Mehrspieler:** bräuchte einen Server, und der kostet. Das Original setzt ebenfalls auf Bots.
- **Vibration:** Safari auf dem iPad unterstützt sie nicht.
