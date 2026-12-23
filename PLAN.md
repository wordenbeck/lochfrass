# Lochfrass! – Plan

Eigenes Loch-Schluck-Spiel für das iPad als PWA. Werbefrei, kostenlos, für Thomas und die Familie.
Die Spielmechanik kennt man aus den „Loch“-io-Spielen, Name, Welten und Comic-Look sind eigene.
Das Spielkonzept steht in `KONZEPT.md`.

Live: https://wordenbeck.github.io/lochfrass/

## Entscheidungen
- Gerät: iPad (Touch-Joystick: Finger irgendwo ablegen und ziehen), am Mac zusätzlich Maus/WASD
- Runde: 2 Minuten, drei Modi: Klassik (Punkte, nach dem Geschlucktwerden 3 s Pause), Solo (ohne Gegner, % der Welt), Battle (wer geschluckt wird, ist raus)
- Startplatz: jede Runde woanders. `startPlatz()` sucht eine Stelle neben der Straße mit mindestens 6 kleinen Dingen in Reichweite, ohne Haus vor der Kamera und nie zweimal hintereinander im selben Block
- Spielerprofile: „Wer spielt?“ beim Start, jeder hat eigene Punkte, Sterne und eigenes Loch. Alte Spielstände wurden zu „Spieler 1“
- Jede Welt hat einen Endboss, den nur der Spieler schlucken kann (+1.500 Punkte). Er versinkt senkrecht im Loch
- Echte Physik (Rapier): Dinge kippen über die Lochkante, verkanten sich und fallen hinein. Häuser haben 1–3 Etagen (Hochhäuser mehr), die einzeln abbrechen
- Schwierigkeit wählbar (Leicht / Normal / Schwer). Gegner starten langsam und werden über eine Anlaufzeit schneller und schlauer
- Look: Comic (Cel-Shading, dunkle Konturlinien, kräftige Farben, runde Formen)
- Details: „Detaillierter“ heißt, dass die vorhandenen Dinge feiner gebaut sind. Zusätzliche Dinge stehen keine herum. Seit dem 23.12. gilt das für alle fünf Welten: Räder drehen sich, Leute und Tiere bewegen die Beine, Laub, Fahnen und Strandhafer wiegen sich im Wind, Wasser hat Ufer, Schaum und Wellen, Lampen und Schilder leuchten
- Die Dinge stehen dabei an denselben Stellen. Neue Zufälle für reine Deko ziehen ihre Zahlen deshalb aus einem eigenen Zufallsgenerator (`LR`, `lpick`, `chance` in `kit.js`). Collider und Werte bleiben unverändert, damit die Balance gleich bleibt
- Kamera (von Thomas mit den Reglern eingestellt): Höhe 25,5, Neigung am Start 55°, ab Lochgröße 2 (Bäume) 45°, Mitwachsen 0,35, Bildwinkel 46° (`CAM` in `main.js`). Die Neigung wechselt weich, die Kamera fährt mit dem Loch nach oben
- Kamera-Regler: Spiel mit `?kamera` hinter der Adresse öffnen (z. B. wordenbeck.github.io/lochfrass/?kamera). Dann gibt es unten links Regler, die Zeit läuft nicht ab, und „Werte kopieren" liefert die Zeile für `main.js` (`js/kamera.js`)
- Freie Sicht: Häuser, die das Loch verdecken würden, werden durchsichtig, solange sie stehen. Nur vom Erdgeschoss bleibt ein Hauch stehen (28 %), der Rest verschwindet fast (6 %). Kippt oder sinkt ein Haus, ist es wieder ganz zu sehen
- Kamera im Finale: Ab Lochgröße 9 fährt sie nur noch knapp halb so schnell zurück, damit das Riesenloch das Bild füllt. Am Kartenrand bleibt sie ein Stück zurück, damit nicht die halbe Fläche leere Wiese ist
- Neustart und „Nochmal“ laden die Seite nicht neu, die Welt wird in einem Augenblick zurückgesetzt. Nur ein Weltwechsel lädt neu und zeigt solange ein Bild der Welt
- Technik: `index.html` plus JS-Module. Three.js und Rapier liegen in `vendor/`, das Spiel braucht also keinen fremden Server. Sound per Web Audio (ohne Dateien), keine Build-Tools, Hosting auf GitHub Pages (0 €)

## Welten
Jede Welt ist ein eigenes Modul `js/world-<id>.js` mit `env` (Himmel, Licht, Schwerkraft, Staubfarbe, Farben im Schacht, XP je Stufe, was in welche Stufe passt) und `create()`.
Alle Welten sind von Anfang an spielbar. Weltwert = Summe aller Objektwerte, daran hängen die Sterne-Schwellen.

| Welt | Endboss | Besonderheit | Objekte | Weltwert |
|---|---|---|---|---|
| 🏘️ Vorstadt | Riesenturm | Häuser mit Gärten (Pool, Trampolin, Schaukel …), Wohnblöcke mit Läden, Parks mit Spielplatz und Enten, Plätze mit Café und Markt, Ampeln, Bushaltestellen, Autos, Taxis, Lieferwagen, Busse, Hunde | 1.640 | 9.129 |
| 🏖️ Sonnenbucht | Leuchtturm (Lichtkegel dreht sich) | Strand, Hafen mit Containern, Hotels, Buggys, Krabben | 1.409 | 8.885 |
| 🚜 Bauernhof | Windmühle (Flügel drehen sich) | Scheunen, Silos, Felder, Weiden, Traktoren, Tiere | 1.568 | 8.669 |
| 🎡 Rummelplatz | Freifallturm (Gondel fällt) | Karussells, Riesenrad, Autoscooter, Zirkus, Geisterbahn | 1.396 | 8.282 |
| 🚀 Mondbasis | Rakete | wenig Schwerkraft, Kuppeln, Module, Rover, Kristalle, Krater, runder Horizont mit Sternen und Erde | 1.488 | 8.970 |

Wie schnell man in einer Welt wächst, steht in `env.xp`: so viele XP braucht jede Stufe (siehe „Stufen“).

## Gegner und Schwierigkeit
Gegner wachsen nach demselben Fahrplan wie du, jeder mit eigenem Rückstand (`verzug`). Einer ist dein **Rivale**: Er will dir immer ein paar Sekunden voraus sein und ist dadurch oft eine Stufe größer. Ab Sekunde 82 lässt er nach, im Finale ziehst du an ihm vorbei.

| | Gegner | Tempo Start → Ende (Anlaufzeit) | Rückstand in s | Rivale voraus | jagen dich ab (Klassik / Battle) | jagen / verschnaufen | Bremse |
|---|---|---|---|---|---|---|---|
| Leicht | 3 | 55 % → 80 % (90 s) | 16 / 28 / 40 | kein Rivale | nie / Sekunde 50 | 4 s / 10 s | 40 % |
| Normal | 3 | 65 % → 92 % (60 s) | 8 / 20 / 34 | 6 s | Sekunde 40 / 30 | 5 s / 8 s | 55 % |
| Schwer | 4 | 75 % → 95 % (40 s) | 2 / 10 / 18 / 28 | 7 s | Sekunde 25 / 20 | 7 s / 5 s | 75 % |

- Bremse: Ein Gegner, der schon größer ist als du, wächst nur noch mit diesem Anteil weiter. Für den Rivalen gilt sie nicht, dafür wird er stark gebremst, sobald er mehr als 1,6-mal so groß ist wie du
- Jagd: Nach ein paar Sekunden geht dem Jäger die Puste aus. Er wird langsam, schnauft und lässt dich eine Weile in Ruhe
- **Geschluckt worden?** Du verlierst eine Stufe (auf Schwer zwei), wächst bis zu deiner alten Größe doppelt so schnell und hast Schonzeit (20 / 16 / 9 s). Danach ist der Rivale satt und jagt dich nicht mehr gezielt (auf Schwer erst nach dem zweiten Mal)
- Ein Loch schluckt ein anderes, wenn es mindestens 1,2-mal so groß ist (`SCHLUCKT`)

## Sterne
- Klassik: Punkte als Vielfaches des Weltwerts, die Punkte enthalten den Combo-Faktor. Leicht 0,15 / 0,6 / 1,6 · Normal 0,35 / 0,9 / 1,5 · Schwer 0,3 / 0,8 / 1,25
- Solo: 10 / 40 / 70 % der Welt (nach Wert). Der Autopilot schafft schwach 8 %, mittel 39 %, stark 61 %
- Battle: ★ unter den Top 2 · ★★ Sieg · ★★★ Sieg mit mindestens 2 eigenen Kills
- Bestwerte von vor dem 23.12. entstanden nach den alten Punkteregeln (bis zum Fünffachen der heutigen Punkte). Sie bleiben im Profil (`bestAlt`) und stehen klein daneben, neue Rekorde beginnen von vorn
- Die Ergebniskarte zeigt immer zwei nächste Ziele mit Balken: den nächsten Stern (oder die nächste Aufgabe) und die nächste Farbe oder den nächsten Avatar

Eingemessen mit dem Autopilot in drei Stärken, alle fünf Welten zusammen (23.12.). Die Zahl ist der mittlere Punktestand als Vielfaches des Weltwerts:

| | schwach (0.6) | mittel (0.8) | stark (1.0) |
|---|---|---|---|
| Leicht | 0,12 | 0,62 | 1,64 |
| Normal | 0,08 | 0,44 | 0,93 |
| Schwer | 0,04 | 0,37 | 0,99 |

## Stufen
Neun Stufen, jede macht das Loch um etwa denselben Faktor größer und schaltet eine neue Sorte Dinge frei. Gut ein Drittel des Wachstums kommt schon beim Fressen, der Rest als Schub beim Aufstieg (`UNTERWEGS`). Nach der letzten Stufe wächst es noch um höchstens 30 %.

| Stufe | Name | Radius | geplant ab | In der Vorstadt passt jetzt hinein |
|---|---|---|---|---|
| 1 | Mauseloch | 0,60 | 0 s | Kleinkram, Laternen, Menschen |
| 2 | Gully | 0,82 | 8 s | kleine Büsche |
| 3 | Kaninchenbau | 1,10 | 17 s | große Büsche |
| 4 | Schlagloch | 1,60 | 27 s | Autos |
| 5 | Krater | 2,25 | 38 s | Bäume und Busse |
| 6 | Schacht | 3,20 | 50 s | Brunnen und Gartenhäuser |
| 7 | Schlund | 4,95 | 63 s | Häuser |
| 8 | Abgrund | 7,75 | 77 s | Wohnblöcke |
| 9 | Schwarzes Loch | 10,55 | 91 s | der Endboss |

XP, die jede Stufe braucht (`env.xp`), je Welt eingemessen:

| Welt | 1→2 | 2→3 | 3→4 | 4→5 | 5→6 | 6→7 | 7→8 | 8→9 |
|---|---|---|---|---|---|---|---|---|
| Vorstadt | 11 | 24 | 26 | 60 | 95 | 160 | 300 | 500 |
| Sonnenbucht | 9 | 20 | 20 | 60 | 110 | 130 | 290 | 600 |
| Bauernhof | 9 | 17 | 40 | 55 | 100 | 150 | 250 | 500 |
| Rummelplatz | 9 | 20 | 30 | 55 | 130 | 160 | 230 | 450 |
| Mondbasis | 7 | 15 | 24 | 60 | 120 | 160 | 280 | 600 |

- **Fahrplan** (`FAHRPLAN`): Wer hinterherhinkt, wächst pro Bissen etwas mehr (bis zum Doppelten). So kommen auch Jüngere zu den großen Häusern
- Lochtempo = 5 + 0,75 · Radius
- Gemessen (Autopilot 0.8, Klassik, Normal, je 6 Runden): Stufe 2 nach 7–11 s, Stufe 5 nach 41–51 s, Stufe 9 nach 93–104 s, Endboss geschluckt nach 106–118 s in 23 von 30 Runden. Vor dem 23.12. waren die Stufen 2–5 nach 17 s durch und Stufe 9 nach 75–90 s

## Punkte und Combo
- Ein Ding bringt seinen Wert mal Combo. Zum Zählen muss es mindestens 12 % so groß sein wie das Loch, Krümel verlängern nur ein bisschen die Zeit
- ×2 ab 5, ×3 ab 12, ×4 ab 20, ×5 ab 30 Bissen in Folge. Je höher die Combo, desto schneller muss der nächste kommen (1,6 s am Anfang, 1,05 s bei ×5). Der Balken unter der Combo zeigt, wie viel Zeit noch bleibt. Gegner bekommen höchstens ×2
- Krümel werden 0,4 s gesammelt und erscheinen als eine Zahl am Rand, ein ordentlicher Bissen bekommt sofort eine große

## Das lebendige Loch (`js/loch.js`, `js/gesicht.js`)
- Der Rand ist ein elastischer Ring aus sechs gedämpften Federn: Er atmet, streckt sich beim Fahren, reckt sich nach Futter, schwabbelt nach jedem Bissen und zittert vor Gefahr. Die Physik rechnet immer mit dem runden Loch, gewackelt wird nur im Bild
- Augen auf jedem Loch: schauen auf Gefahr, Beute oder Futter, blinzeln, sehen sich im Stand um, freuen sich nach großen Bissen. Alles malt der Grafikchip, ein Gesicht kostet einen Zeichenbefehl
- Im Schacht läuft der Bissen als Beule nach unten

## Wie die Welt reagiert (`js/leben.js`)
- Leute und Tiere, die hineinpassen würden, erschrecken, reißen die Arme hoch und rennen kurz weg. Knapp jeder Fünfte merkt nichts
- Autos bremsen vor einem gefährlich großen Loch und hupen. Wer 2,6 s gestanden hat, fährt trotzdem weiter
- Töne: Menschen, Tiere, Blech und Laub klingen verschieden, die Tonhöhe steigt mit der Combo

## Physik-Regeln (`js/physics.js`)
- Beweglich wird nur, was hineinpasst (Schluckgröße bis 1,06-mal Lochradius). Größeres neigt sich nur zum Loch und federt zurück, am stärksten, wenn es fast passt
- Ist die Mitte über dem Loch und das Ding kippt, ist es gefangen: Es fällt mit dem Loch mit und kann nicht wieder herausspringen. Langes dreht sich kopfüber
- Nichts fliegt: Tempo nach oben höchstens 1,4 m/s, zur Seite 2,2 m/s plus Eigentempo, dazu eine Grenze fürs Drehen
- Was schon beim Aufbau ineinandersteckt (Laterne im Dach, Baum an der Wand), darf aneinander vorbei. Sonst würde Rapier es auseinandersprengen
- Kronen, Schirme und Ballons wiegen fast nichts, damit Bäume und Palmen auf der Seite liegen bleiben
- Fahrzeuge verlieren über einem Loch, in das sie passen, sofort den Schwung
- Was weit weg vom Loch ist, rollt aus und liegt nach spätestens 4 s still

## Loch-Looks
- Farben (nach Sternen): Minze (0★) · Koralle (1★) · Gold (4★) · Bonbon (9★) · Regenbogen (17★) · Lava (30★) · Galaxie (50★). Bis zum 23.12. kosteten sie 3 / 5 / 8 / 12 / 16 Sterne. Was jemand damals schon hatte, behält er (`frei` im Profil)
- Avatare (nach Punkten, gesammelt über alle Runden): Dino 2.000 · Hai 8.000 · Frosch 18.000 · Krake 32.000 · Drache 50.000 · Monster 75.000 · Roboter 105.000 · UFO 140.000 · Vulkan 190.000 · Schwarzes Loch 250.000. Ein mittlerer Spieler sammelt rund 5.000 Punkte pro Runde und hat nach etwa 50 Runden alle. Am 23.12. wurden die Preise halbiert, weil es mit der neuen Combo weniger Punkte gibt

## Icon
`icon.svg` (Quelle) → `icon-180/192/512.png` per Headless-Chrome + sips. `manifest.json` für den Homescreen (Vollbild).

## Wie das Spiel zeichnet (`js/render.js`)
Früher bekam der Grafikchip für jedes Ding einen eigenen Befehl, bis zu 4.400 pro Bild. Jetzt liegen alle Dinge einer Welt in wenigen großen Speicherblöcken, und pro Bild geht nur noch eine Liste der sichtbaren Stücke hinaus. Gemessen am Mac (23.12.):

| | vorher | jetzt |
|---|---|---|
| Rechenzeit pro Bild | 9–13 ms | 2–3 ms |
| Zeichenbefehle pro Bild | rund 4.000 | 26–63 |
| ganzes Bild mit Grafikchip, iPad-Auflösung | 6–14 ms | 4–7 ms, bei rund 30 % mehr Bildpunkten |

Für 60 Bilder pro Sekunde sind 16,7 ms erlaubt. Kommt ein Gerät nicht mit, rechnet das Spiel von selbst mit etwas weniger Bildpunkten (`tempo()`).

- Bewegte Teile (Räder, Beine, Laub) bewegt der Grafikchip selbst. Dafür trägt jedes Teil eine kleine Anweisung (`sway`, `spin`, `legs` … in `kit.js`)
- Kleine Teile werden nur in der Nähe der Kamera gezeichnet
- Der Boden reicht weiter, als die Kamera sehen kann (`umland` in `kit.js`), damit nie eine Kante ins Bild kommt

## Offline-Modus (`sw.js`)
Nach dem ersten Start liegt das ganze Spiel auf dem Gerät und startet auch ohne Internet. Im Menü steht dann „Läuft auch ohne Internet“.

- **Eine Versionsnummer zum Hochzählen gibt es nicht.** Bei jedem Start fragt der Helfer beim Server nach, ob sich Dateien geändert haben. Wenn ja, lädt er alles in ein neues Fach und schaltet erst um, wenn jede Datei da ist
- Die neue Version erscheint von selbst, solange noch niemand etwas angetippt hat, sonst beim nächsten Gang ins Menü. Eine laufende Runde wird nie unterbrochen
- Jede Version bekommt eigene Adressen (`~<Nummer>/js/…`), weil Browser sonst alte Programmteile aus dem Arbeitsspeicher weiterbenutzen
- **Neue Datei im Spiel?** Dann in `sw.js` in die Liste `DATEIEN` eintragen, sonst fehlt sie beim ersten Start ohne Internet
- Alle Projekte auf wordenbeck.github.io teilen sich einen Speicher. Lochfrass fasst nur Fächer an, deren Name mit `lochfrass-` beginnt

## Stand
| Phase | Inhalt | Status |
|---|---|---|
| 0–1c | Prototyp, Comic-Grafik, Modi, Combo, Sound, Autoverkehr, Siegerpodest | ✅ |
| 2 | Echte Physik, Etagen-Häuser, Spielerprofile, Avatare, schnelleres Wachstum | ✅ |
| 3 | Welten 2–5 mit eigenem Endboss, Gegner-Bremse, Wachstum je Welt abgestimmt | ✅ |
| 3b | Detail-Runde: Häuser, Bäume, Leute, Böden in allen Welten feiner, dazu Fahrzeuge und Kleinkram der Vorstadt | ✅ |
| 3c | Eigene Dinge der anderen Welten genauso fein (Boote, Traktoren, Fahrgeschäfte, Mondmodule …) | ✅ 23.12. |
| 5 | Offline spielbar, neue Versionen kommen von selbst | ✅ 23.12. |
| 6 | Neues Zeichnen, Verkehr mit Ampeln und Vorfahrt, Pause, Finale, Menü mit Bildern, freie Sicht | ✅ 23.12. |
| 7 | Nach fremder Kritik: gleichmäßige Stufen, Rivale und Finale, ruhige Physik, lebendiges Loch, Combo mit Können, Leute und Autos reagieren, neue Startplätze, nächste Ziele auf der Ergebniskarte | ✅ 23.12. |
| 4 | Spielgefühl am iPad prüfen: Tempo, Steuerung, Ton | als Nächstes, macht Thomas |

Geprüft am 23.12. am Mac mit Chrome und mit der Safari-Technik (WebKit), mit simulierten Fingern und in den Bildgrößen von iPad und Handy. Auf einem echten iPad noch nicht.

## Testen
Lokal: Server „lochfrass“ aus `.claude/launch.json` (Port 8060). Der Offline-Helfer ist dort aus, damit Änderungen sofort zu sehen sind. Mit `?sw` hinter der Adresse lässt er sich einschalten.

In der Browser-Konsole:
- `__lf.mode('solo')` oder `__lf.mode('battle', 'schwer')` wählt Modus und Schwierigkeit
- `__lf.ap(0.8, 0.8)` lässt den Autopilot wie einen durchschnittlichen Menschen spielen (Tempo, Klugheit)
- `__lf.sim(120, true)` spielt eine Runde im Schnelldurchlauf und meldet, wann welche Stufe erreicht wurde
- `__lf.view(x, z, radius)` setzt Loch und Kamera sofort an eine Stelle, gut für Vergleichsbilder
- `__lf.auto()` lässt den Autopilot in Echtzeit spielen, zum Zuschauen
- `__lf.xp([11, 24, …])` probiert andere XP je Stufe aus, `__lf.look('hai')` ein anderes Aussehen
- Welt wechseln: im Profil (`lochfrass-p-<id>`) das Feld `world` setzen und neu laden

Achtung: Testrunden speichern Punkte und Sterne im Browser. Deshalb mit einem eigenen Testprofil spielen und danach nur dieses über „Spieler löschen“ entfernen. Die anderen `lochfrass-`-Einträge im localStorage sind echte Spielstände.
