# Design references

## Invoice pad and hand stamp (current design)

Opened in a browser on 2026-12-26 at 1280x800, first screen only. We take principles. No layout, asset or copy is copied.

| Reference | Taken |
| --- | --- |
| [T3 Code](https://t3.codes/) | Large tight headline on the left, the product itself as the main picture |
| [Better Stack](https://betterstack.com/) | One lit scene across the first screen, quiet navigation around it |
| [Mercury Invoicing](https://mercury.com/invoicing) | A real invoice sheet on a pale surface, sober type |
| [Stripe Invoicing](https://stripe.com/invoicing) | The invoice as the client gets it, large enough to read |
| [Midday](https://midday.ai/) | A neutral finance tool with a photographed surface |

- World: an invoice pad and a hand stamp on a pale desk, seen from straight above in soft studio light.
- Colour: cool paper grey and graphite. Ink blue has one meaning, what your client can read. Partner logos keep their own colours.
- Type: Schibsted Grotesk, with Reddit Mono for codes. Icons: Phosphor.
- The form is the paper. The pad, card, stamp and paper pile are Blender renders. The pad and card pictures are cut in nine, so they fit any size, and the text on them is page text. Plain colours stand in if a picture fails.
- The stamp presses only when something happened: an example payment, a finished payment, a link that is ready, or the result of a receipt check.
- The dark card is always what the public chain knows.
- Sample receipt numbers are recomputed in the page. The log is the output of `npm run e2e` from 24 December 2026. Other names, wallets and amounts are examples.

## The bookkeeper's desk, replaced on 2026-12-26

Viewed in a browser on 2026-12-23. We take principles only. Pinterest showed a blank page without an account, and Behance thumbnails did not load, so neither is used here.

### M Square Design, Geometric Rubber Stamp, by Mohamed Faitiha (Dribbble)

https://dribbble.com/shots/27888797-M-Square-Design-Geometric-Rubber-Stamp

Saw: a turned wooden stamp lying beside its own impression, in soft window light.

- Take: the tool and its mark share the frame, so the stamp explains itself. Wood grain and one light direction carry the realism.
- Change: the stamp is operable. It presses "Lunas" (paid) through every copy of a receipt.

### Receipt Voucher design and printing, by Mohammed Delwar Hussain (Dribbble)

https://dribbble.com/shots/26247253-Receipt-Voucher-design-printing

Saw: a thick landscape voucher pad with numbered sheets and a bound edge.

- Take: the proportions, the bound spine and the visible stack of sheets.
- Change: an Indonesian kuitansi book with four coloured copies. Each copy blocks out what its reader must not see.

### INK STAMP, Framer component, by Websensory (Dribbble)

https://dribbble.com/shots/27987074-INK-STAMP-Framer-Component

Saw: a stamp that drops onto the page and leaves worn ink.

- Take: a fast drop, a small shake, and ink with gaps in it.
- Change: the visitor triggers it, and the result depends on real data. A changed amount gets "No match" in red.

### Mount St Printers, found in the Awwwards stationery search

https://www.awwwards.com/inspiration_search/stationery/

Saw: a printed material filling the whole screen, with large lettering set straight on it.

- Take: the material is the page background, not a picture in a box.
- Change: one blue desk runs behind the page, and scrolling moves the camera along it.

### What each object stands for

| Object | Real thing | What its movement means |
| --- | --- | --- |
| Invoice on the pad | The invoice from the payment link. On app pages it shows the visitor's own text | A sheet pulled out is the version another reader gets |
| Solid ink bar | A line that reader does not receive | None |
| Dark slip, "What everyone else sees" | The public record on BNB Chain | A new line is a new transaction |
| BNB Chain logo on the slip | The chain that publishes the record | None |
| Privacy Pools logo on the box | The protocol that runs the pool | None |
| Stamp | The payment landing in the pool, or the result of a receipt check | It presses when the state changes |
| Red box | The shared pool contract | A coin going in is a deposit. A coin crossing over is a payment |
| Grey coins | Other people's deposits. The number of coins is not a real count | None |
| Clipboard and magnifier | The receipt check. It compares the number the pool stored with the number the sum gives | The digits change with the amount |

A mug, a pen and paper clips were on the desk in the first preview. They stood for nothing and were removed.

### Cold reads

Fresh readers saw only the first screen, once in full and once with the headline and intro hidden.

- Round 1 (23 Dec, preview). With text: invoicing for crypto, but the reader could not tell what the public sees. Without text: invoices and receipts, and privacy "only by inference". Both called the mug and clips decoration, and "deposit tag" jargon.
- Round 2 (24 Dec, product). With text: "send an invoice, get paid in BNB, hide your receiving wallet from the client". Without text: "you bill a client, they pay on-chain, and your wallet address is hidden", for freelancers and small studios. Both named the dark slip as the public record. Passed.
- Changed after round 2: one of two lines that said the same thing, the menu label "Get paid", and a cropped stamp on phones.
- Still open: English readers do not know the word "Kuitansi".

## Earlier design, replaced on 2026-12-24


Viewed in a browser on 2026-12-20. We take principles only. No layout, asset, copy or brand is copied.

### 1. Guilloche, by Tomasz Biernat (Dribbble)

https://dribbble.com/shots/442255-Guilloche

Saw: fine light lines on flat grey, built from repeating bands and a large rosette cut off by the frame.

- Take: two line families (straight woven bands and a rosette). Thin even strokes make depth without glow or gradient. Crop the rosette so it reads as part of a bigger printed sheet.
- Change: draw our own curves in code on deep carbon blue, at low contrast. Keep lines away from body text. The rosette stands for the pool, and payments fade as they enter it.

### 2. NEXPAY: Crypto Without the Jargon, by Anastasiia Netreba (Dribbble)

https://dribbble.com/shots/27843742-NEXPAY-Crypto-Without-the-Jargon

Saw: a tilted paper receipt with dashed row rules, one large total, a barcode and a torn edge, next to a phone screen on red.

- Take: the slip reads in seconds. Labels left, values right, one dashed rule per row, one value much larger than the rest, and a short line under it saying what it means.
- Change: the sheet is a full invoice, the only centrepiece, barely tilted, with no phone and no sticker. No barcode, because we have nothing for it to encode. Carbon blue, not red. No wireframe mesh.

### 3. RAILGUN landing page

https://railgun.org

Saw: a flat dark hero with a large left headline and a ruled grid holding four figures. Further down, numbered screens with one centred sentence each and a lot of empty space.

- Take: hairline rules as structure, and one idea per scroll step.
- Change: each step shows what the public chain records in that state, so the sentence has proof beside it. No volume figures, since we would have to invent them. No icons inside sentences and no violet accent.

### 4. Privacy Pools app page

https://privacypools.com

Saw: a dark page where one task card (tabs, amount, what you receive) is usable before connecting a wallet.

- Take: the thing to try is on the first screen. Input and result sit together in one card.
- Change: our card is the invoice with four readers (Client, You, Accountant, Public). It works with a labelled example and needs no wallet.

### 5. Aztec landing page (hero only)

https://aztec.network

Saw: a very large centred serif headline, partly italic, over a soft blurred colour field, with a thin nav bar.

- Take: a short plain headline with plenty of room, and a background that hints at "hidden".
- Change: hidden is shown on the data itself (covered fields on the slip), not by blurring the whole hero. No blur field, no frosted nav. Headline sits left of the invoice.

### What this means for the build

- Hero: carbon blue, our line pattern, a narrow headline column, a large invoice beside it. On a phone the invoice follows the headline.
- Scroll story: one diagram stays in place while three steps (deposit, payment, proof) change what the public chain shows.
- Motion: covered fields get a solid bar and the diagram moves between states. With reduced motion, the text and every state stay readable without movement.
