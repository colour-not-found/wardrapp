# Wardrapp, prototyp aplikacji mobilnej

Interaktywny prototyp aplikacji, w której najważniejsze są zdjęcia ubrań. Powstał w ramach projektu do portfolio (przedmiot: Strategia biznesowa tworzenia produktów mobilnych). Pierwotna koncepcja z 2023 roku zakładała przymierzanie ubrań w AR. W prototypie zastąpiło ją przymierzanie na zdjęciu użytkownika, które działa także z ofertami z Vinted i z wymiany.

## Co jest w środku
- Wygląd oparty na Material Design 3: zaokrąglone przyciski, filtry w postaci chipów, okna wysuwane od dołu i dolny pasek nawigacji.
- Jasne, ciepłe tło (`#FAF8F6`) i stonowany śliwkowy akcent (`#5E3A6B`), żeby zdjęcia ubrań były dobrze widoczne.
- Wersja polska i angielska (`src/i18n.js`). Przełączają się wszystkie teksty, w tym opisy produktów i odpowiedzi stylistki.
- Tryb jasny i ciemny (`styles/tokens.css`).
- Brak procesu budowania. Wystarczy otworzyć `index.html`, a folder można od razu opublikować na GitHub Pages.

## Ekrany (11)
1. Start
2. Odkrywaj: siatka ubrań z wyszukiwarką i filtrami
3. Karta produktu: dopasowanie do palety, rozmiar, porównanie cen
4. Przymierzalnia: ubranie na Twoim zdjęciu, porównanie przed i po, własne zdjęcie
5. Szafa: ubrania, kreator zestawów, lista rzeczy do kupienia
6. Kolory: paleta dobrana do urody
7. Okazje: promocje ze sklepów i Vinted
8. Społeczność: zestawy innych osób, ankieta, pytania
9. Profil: ustawienia i plan PRO
10. Wymiana ubrań: propozycje wymiany jeden do jednego
11. Rozmowa ze stylistką: odpowiedzi z kartami produktów

## Uruchomienie i publikacja
Otwórz `index.html` w przeglądarce. Żeby opublikować prototyp, wrzuć ten folder do repozytorium na GitHubie i włącz **Settings, Pages, Deploy from a branch** dla gałęzi `main` i katalogu głównego.
