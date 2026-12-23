# Lochfrass! – Plan

Eigenes Loch-Schluck-Spiel für das iPad als PWA. Werbefrei, kostenlos, für Thomas und die Familie.
Die Spielmechanik kennt man aus den „Loch“-io-Spielen, Name, Welten und Comic-Look sind eigene.
Das Spielkonzept steht in `KONZEPT.md`.

Live: https://wordenbeck.github.io/lochfrass/

## Entscheidungen
- Gerät: iPad (Touch-Joystick: Finger irgendwo ablegen und ziehen), am Mac zusätzlich Maus/WASD
- Runde: 2 Minuten, drei Modi: Klassik (Punkte, Respawn nach 3 s), Solo (ohne Gegner, % der Welt), Battle (wer geschluckt wird, ist raus)
- Spielerprofile: „Wer spielt?“ beim Start, jeder hat eigene Punkte, Sterne und eigenes Loch. Alte Spielstände wurden zu „Spieler 1“
- Jede Welt hat einen Endboss, den nur der Spieler schlucken kann (+1.500 Punkte). Er versinkt senkrecht im Loch
- Echte Physik (Rapier): Dinge kippen über die Lochkante, verkanten sich und fallen hinein. Häuser haben 1–3 Etagen (Hochhäuser mehr), die einzeln abbrechen
- Schwierigkeit wählbar (Leicht / Normal / Schwer). Gegner starten langsam und werden über eine Anlaufzeit schneller und schlauer
- Look: Comic (Cel-Shading, dunkle Konturlinien, kräftige Farben, runde Formen)
- Details: „Detaillierter“ heißt, dass die vorhandenen Dinge feiner gebaut sind. Zusätzliche Dinge stehen keine herum. Seit dem 23.12. gilt das für alle fünf Welten: Räder drehen sich, Leute und Tiere bewegen die Beine, Laub, Fahnen und Strandhafer wiegen sich im Wind, Wasser hat Ufer, Schaum und Wellen, Lampen und Schilder leuchten
- Die Dinge stehen dabei an denselben Stellen. Neue Zufälle für reine Deko ziehen ihre Zahlen deshalb aus einem eigenen Zufallsgenerator (`LR`, `lpick`, `chance` in `kit.js`). Collider und Werte bleiben unverändert, damit die Balance gleich bleibt
- Kamera (von Thomas mit den Reglern eingestellt): Höhe 25,5, Neigung am Start 55°, ab Lochgröße 2 (Bäume) 45°, Mitwachsen 0,35, Bildwinkel 46° (`CAM` in `main.js`). Die Neigung wechselt weich, die Kamera fährt mit dem Loch nach oben
- Kamera-Regler: Spiel mit `?kamera` hinter der Adresse öffnen (z. B. wordenbeck.github.io/lochfrass/?kamera). Dann gibt es unten links Regler, die Zeit läuft nicht ab, und „Werte kopieren" liefert die Zeile für `main.js` (`js/kamera.js`)
- Freie Sicht: Häuser, die das Loch verdecken würden, werden durchsichtig, solange sie stehen. Kippt oder sinkt ein Haus, ist es wieder ganz zu sehen
- Neustart und „Nochmal“ laden die Seite nicht neu, die Welt wird in einem Augenblick zurückgesetzt. Nur ein Weltwechsel lädt neu und zeigt solange ein Bild der Welt
- Technik: `index.html` plus JS-Module. Three.js und Rapier liegen in `vendor/`, das Spiel braucht also keinen fremden Server. Sound per Web Audio (ohne Dateien), keine Build-Tools, Hosting auf GitHub Pages (0 €)

## Welten
Jede Welt ist ein eigenes Modul `js/world-<id>.js` mit `env` (Himmel, Licht, Schwerkraft, Staubfarbe, Wachstum) und `create()`.
Alle Welten sind von Anfang an spielbar. Weltwert = Summe aller Objektwerte, daran hängen die Sterne-Schwellen.

| Welt | Endboss | Besonderheit | Objekte | Weltwert | Wachstum |
|---|---|---|---|---|---|
| 🏘️ Vorstadt | Riesenturm | Häuser mit Gärten (Pool, Trampolin, Schaukel …), Wohnblöcke mit Läden, Parks mit Spielplatz und Enten, Plätze mit Café und Markt, Ampeln, Bushaltestellen, Autos, Taxis, Lieferwagen, Busse, Hunde | 1.640 | 9.129 | 1,0 |
| 🏖️ Sonnenbucht | Leuchtturm (Lichtkegel dreht sich) | Strand, Hafen mit Containern, Hotels, Buggys, Krabben | 1.409 | 8.885 | 1,0 |
| 🚜 Bauernhof | Windmühle (Flügel drehen sich) | Scheunen, Silos, Felder, Weiden, Traktoren, Tiere | 1.568 | 8.669 | 1,2 |
| 🎡 Rummelplatz | Freifallturm (Gondel fällt) | Karussells, Riesenrad, Autoscooter, Zirkus, Geisterbahn | 1.396 | 8.282 | 1,0 |
| 🚀 Mondbasis | Rakete | wenig Schwerkraft, Kuppeln, Module, Rover, Kristalle, Krater, runder Horizont mit Sternen und Erde | 1.488 | 8.970 | 1,25 |

„Wachstum“ ist ein Faktor auf die XP pro geschlucktem Ding. Bauernhof und Mondbasis haben weitere Wege zwischen den Dingen, deshalb wächst man dort pro Ding etwas mehr. Die Punkte bleiben davon unberührt.

## Schwierigkeit
| | Gegner | Tempo Start → Ende | Anlaufzeit | jagen dich ab (Klassik / Battle) | Gegner-Wachstum | Bremse |
|---|---|---|---|---|---|---|
| Leicht | 3 | 55 % → 80 % | 90 s | nie / Sekunde 50 | 75 % | 40 % |
| Normal | 3 | 65 % → 92 % | 60 s | Sekunde 40 / 30 | 95 % | 55 % |
| Schwer | 4 | 75 % → 95 % | 40 s | Sekunde 25 / 20 | 105 % | 75 % |

Bremse: Ein Gegner, der schon größer ist als du, wächst nur noch mit diesem Anteil weiter. So wird kein Bot zum Riesen, der dich am Ende der Runde frisst.

## Sterne
- Klassik: Punkte als Vielfaches des Weltwerts, die Punkte enthalten den Combo-Faktor. Leicht 0,45 / 1,4 / 2,9 · Normal 0,4 / 1,2 / 2,6 · Schwer 0,3 / 0,9 / 2,0
- Solo: 25 / 50 / 80 % der Welt (nach Wert)
- Battle: ★ unter den Top 2 · ★★ Sieg · ★★★ Sieg mit mindestens 2 eigenen Kills

## Wachstum
Radius = 0,6 + 0,28 · XP^0,5 (XP = gefressene Masse). Lochtempo = 5 + 0,75 · Radius.
Gemessen mit dem Autopilot im Tempo eines Durchschnittsspielers (`__lf.ap(0.8, 0.8)`, Klassik, Normal), Endboss geschluckt nach:

| Welt | 23.12. | davor | Läufe |
|---|---|---|---|
| Vorstadt | 1:25 | 1:52 | 6 |
| Sonnenbucht | 1:45 | 1:58 | 6 |
| Bauernhof | 1:25 | 1:21 | 6 |
| Rummelplatz | 1:43 | 1:32 | 7 |
| Mondbasis | 1:24 | 1:22 | 6 |

Angegeben ist der mittlere Lauf. Einzelne Läufe weichen um 20 Sekunden und mehr ab, in manchen schafft der Autopilot den Endboss gar nicht. Kleine Unterschiede in der Tabelle bedeuten also nichts.
Erste Autos nach etwa 10–15 s, erste Häuser nach etwa 30–45 s.

## XP & Stufen
1 Kleinkram & Menschen · 2 Laternen & Bänke · 3 Büsche · 4 Autos · 5 Bäume · 6 Brunnen & Gartenhäuser · 7 Häuser · 8 Wohnblöcke · 9 Endboss.
Die Anzeige oben links zeigt Stufe und XP bis zur nächsten Stufe. Beim Aufstieg: „Stufe N!“, Fanfare, Welle und Wolkenkranz.

## Loch-Looks
- Skins (nach Sternen): Minze (0★) · Koralle (1★) · Gold (3★) · Bonbon (5★) · Regenbogen (8★) · Lava (12★) · Galaxie (16★)
- Avatare (nach Punkten, gesammelt über alle Runden): Dino 5.000 · Hai 20.000 · Frosch 40.000 · Krake 70.000 · Drache 110.000 · Monster 160.000 · Roboter 220.000 · UFO 300.000 · Vulkan 400.000 · Schwarzes Loch 500.000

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
| 4 | Spielgefühl am iPad prüfen: Tempo, Steuerung, Ton | als Nächstes, macht Thomas |

Geprüft am 23.12. am Mac mit Chrome und mit der Safari-Technik (WebKit), mit simulierten Fingern und in den Bildgrößen von iPad und Handy. Auf einem echten iPad noch nicht.

## Testen
Lokal: Server „lochfrass“ aus `.claude/launch.json` (Port 8060). Der Offline-Helfer ist dort aus, damit Änderungen sofort zu sehen sind. Mit `?sw` hinter der Adresse lässt er sich einschalten.

In der Browser-Konsole:
- `__lf.mode('solo')` oder `__lf.mode('battle', 'schwer')` wählt Modus und Schwierigkeit
- `__lf.ap(0.8, 0.8)` lässt den Autopilot wie einen durchschnittlichen Menschen spielen (Tempo, Klugheit)
- `__lf.sim(120, true)` spielt eine Runde im Schnelldurchlauf und meldet, wann welche Stufe erreicht wurde
- `__lf.view(x, z, radius)` setzt Loch und Kamera sofort an eine Stelle, gut für Vergleichsbilder
- Welt wechseln: im Profil (`lochfrass-p-<id>`) das Feld `world` setzen und neu laden

Achtung: Testrunden speichern Punkte und Sterne im Browser. Deshalb mit einem eigenen Testprofil spielen und danach nur dieses über „Spieler löschen“ entfernen. Die anderen `lochfrass-`-Einträge im localStorage sind echte Spielstände.
