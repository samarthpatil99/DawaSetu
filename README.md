# DawaSetu

Explore how someone in India could find a medicine nearby, compare sample pharmacy stock and plan a pickup. The interface also uses the name **MediFind India**.

**This is a prototype.** Prices, stock, verification badges and bookings are examples. No pharmacy receives an order. Search matches and allergy flags are unvalidated demonstrations. Never use them to choose treatment. Use fictional information only.

[Run locally](#run-locally) · [Find a task](docs/ROADMAP.md) · [Contribute](CONTRIBUTING.md) · [Report a security concern](SECURITY.md)

## Try a two-minute demo

1. Start in Bengaluru and search for `bukhar`. Try `बुखार` to compare scripts.
2. Open a result and compare the sample pharmacy listings.
3. Add an item to the basket. Change the quantity and inspect the comparison.
4. Switch cities to explore the sample catalogue. It covers Bengaluru, Mumbai, Delhi NCR, Hyderabad, Pune and Chennai.

The project also demonstrates family profiles, pickup passes and a pharmacy partner view. The patterned square on a pass is illustrative. It does not verify a reservation.

## Run locally

Install Git and Node.js 24 with npm. No account, prescription or API key is needed for the basic demo.

```sh
git clone https://github.com/samarthpatil99/DawaSetu.git
cd DawaSetu
npm ci
npm run dev
```

Open the local address printed by Vite, normally <http://127.0.0.1:3000>. Stop with Ctrl+C.

| Command | What it does |
| --- | --- |
| `npm test` | Runs the automated tests |
| `npm run lint` | Checks TypeScript types |
| `npm run build` | Creates the production bundle in `dist/` |
| `npm run check` | Runs all three checks |
| `npm run contributors` | Lists possible external PR authors over the past year using public GitHub data |

### Maps and privacy

Without a Maps key the app shows a schematic view. For optional Google Maps integration, put a browser key in `.env.local` as `VITE_GOOGLE_MAPS_API_KEY` and restart Vite. Restrict the key by allowed website and API. Browser keys are visible to visitors. Keep secrets out of all client code.

Data can persist in browser storage. Use a separate browser profile, decline location and microphone access for the basic demo, and clear site data afterwards. Optional maps, voice and external links may send information to other services.

## Where to start reading

| Area | Entry point |
| --- | --- |
| Screen navigation and shared state | [App.tsx](src/App.tsx) |
| Sample cities, stock and people | [mockData.ts](src/data/mockData.ts) |
| Search matching | [bilingualSearch.ts](src/utils/bilingualSearch.ts) |
| Basket comparisons | [clinicalSafetyAndBasket.ts](src/utils/clinicalSafetyAndBasket.ts) |
| Maps and route calculations | [pharmacyRouting.ts](src/utils/pharmacyRouting.ts) |
| Browser storage | [storage.ts](src/services/storage.ts) |
| Automated examples | [Utility tests](src/utils/__tests__) |

## Project status and licensing

The repository is public. The owner has not selected a project licence. No general reuse permission is offered here. Please discuss licensing before submitting code. Feedback, reproducible bug reports and accessibility observations are welcome.

See the [contribution guide](CONTRIBUTING.md), [community expectations](CODE_OF_CONDUCT.md) and [maintainer checklist](docs/MAINTAINERS.md).
