# Changelog

## Release 55.15 - OLED dark blue by default, asset depletion worksheet, editable W-2 years

- **OLED dark blue is the default on every page** (Loan Suite, Income Calculator, Quick, Doc Organizer, hub): a deep navy-black palette with dark inputs and light input icons (date pickers, dropdown arrows, spinners). It is applied once for everyone; after that the Look menu or theme switch decides.
- **Asset depletion by guideline:** a Guideline dropdown with Fannie Mae employment-related assets (B3-3.4-06, divided by the loan term), Freddie Mac 240 months (Guide 5307.1) and **Freddie Mac 180 months (Bulletin 2026-10)**, or a custom divisor. Each applies its own deductions (Fannie: down payment, closing and reserves; Freddie: funds to close, gift or borrowed funds and pledged assets), default eligibility by account type, and checks ($30,000 remaining under the 180-month rule, Fannie LTV limits, 12-month seasoning, FHA not allowed). Matches the guideline examples ($972.22 Fannie; $5,000 / $6,666.67 Freddie on $1.2M; $4,166.67 / $6,250 / $8,333.33 on $1.5M).
- **Asset depletion worksheet:** step-by-step calculation with a plain-English explanation, on screen, as its own printout (Print worksheet), and attached to the Income Report whenever asset depletion is used.
- **W-2 years:** each W-2 entry's prior-year and two-years-prior columns have an editable year, for when the latest W-2 on hand is not last year's; the worksheet rules, the report and the Excel export use it.

## Release 55.16 - the Income Calculator is its own page with everything it had in the Full Suite

- **Carried over from the Full Suite's built-in calculator** into the Income Calculator (income-features.js, the original modules): the **VA Income** tab (military base and special pay, BAH, BAS, clothing allowance, service-connected disability compensation, the twelve-month separation rule with re-enlistment, and the **VA residual income test** from VA Lenders Handbook M26-7, chapter 4, with VA / FHA / Conventional treatment); the **Stipulations** builder on the summary; the **asset statement OCR with large-deposit review** and the agency asset guidelines on the Assets tab.
- **Also added:** an **Auto (best fit)** agency choice that uses the agency giving the strongest qualifying result; a **Variable / Other Pay** income type (treated like irregular hours by the income worksheet rules); an optional **job title** on each W-2 entry.
- **The Income Calculator is no longer part of the Full Suite.** Full Suite and the Loan Suite pages have no Income Calculator / Loan Suite switch; anything that would open it opens income-calculator.html. The Documents pages keep their document tools without the calculator's header.

## Release 55.17 - AI document import; OCR into the Loan Suite, Renovation and Income Calculator

- **One AI document import** on the Documents pages (assets/loan-docs-ai.js): choose the document (1003 / URLA, fee sheet, Loan Estimate or Closing Disclosure, contractor estimate, purchase contract, appraisal, credit report, insurance, tax bill, bank statement, lease, income documents or any document), copy the prompt - it lists the exact fields that document can fill - and paste the returned JSON. Every item is listed with a **Place it in** dropdown (about 60 Loan Suite fields in six groups: file and property, loan and value, escrow, closing costs, renovation, assets and rent) and an include box; nothing is applied until you choose Apply. Percentages are converted (6.5% to 0.065). **Read figures from a document on this page** fills the same review table from OCR, without AI. Income documents go to the Income Calculator through the shared OCR handoff and are reviewed there.
- **More OCR dropdown options:** the document reader's destination list grows from 12 to 49 fields, and it recognises fee-sheet, 1003 and contractor-estimate lines (origination, processing, appraisal, credit report, flood and tax service, title, settlement, attorney, survey, recording, inspections, flood insurance, permits, plans, consultant, contractor total, gift funds, rent).
- The older prompt library and JSON quick import are kept, folded under **More prompts and JSON tools**. The Income Calculator's toolbar no longer shows on the Loan Suite Documents pages.

## Release 55.18 - lighter Loan Suite header; draw fees and renovation amount

- **Summary cards redone** (assets/loan-cards.js): one slim row - total loan, monthly payment, cash to close, back-end DTI - with the quote presets, program switch and compare beside it. It repaints only when the loan file changes, and only the figures that changed; the old cards were rebuilt on a one-second timer. Each card still opens the page that owns its figure.
- **Draw fees:** the banner across the top of the page is gone. The same option is a checkbox inside the Renovation section - *Auto-calculate title and inspection draw fees from the draw plan* - always available; ticked, the fees follow the number of draws (5 draws = $1,875 / $375 at the default per-draw fees), unticked they use the amounts entered by hand.
- **Renovation amount:** the setup box and *Contractor / base renovation* are one field and now mirror each other while typing.
- **Less work on an idle page:** two older routines rebuilt the renovation setup card and the property equity card every cycle even when nothing had changed - which also replaced the setup box while you were typing in it. They now rebuild only when their figures change (sections rebuilt while idle: 3 every 5 seconds before, none now).

## Release 55.19 - free-form entry everywhere; calculation checks against the guide and the Comprehensive calculator

- **Every number box takes free-form entries** - $1,234.56, 1,234, 15%, (1,200) and 1,200- (both read as negative). The Income Calculator's number boxes were strict browser number boxes that rejected $ and commas (typing $1,234 stored 0); all 125+ are now free-form text boxes with a numeric keypad on phones, in every tab including loan setup, the pay stub generator and the VA tab. The VA and asset-statement modules also read 1,234 as 1 before; they now read it as 1,234.
- **Every date box takes typed dates** - 9/15/2026, 9/15/26, 2026-09-15, 09152026, Sep 15 2026, 15 September 2026 - in the Income Calculator and on the Loan Suite pages (setup dates and the header As of / Closing boxes, which previously stored the typed text as is). An unreadable date is outlined and the previous value kept; the calendar buttons still work.
- **Freddie Mac asset depletion subtracts required reserves**, as the Comprehensive calculator and the NMB guide do (matches the guide's example: $820,000 / 240 = $3,416.67).
- **New files start on Fannie Mae again** (Auto (best fit) moved to the end of the agency list - as the first option it had become the default).
- **Checked against the NMB guide's worked examples:** 35-hour salaried $4,853.33; MTA bus operator $7,193.33 base + $1,601.33 overtime and differential = $8,794.67; S-corp 50% owner $9,416.67; asset depletion $2,277.78 (Fannie) and $3,416.67 (Freddie). All 57 NMB workbook cases still match.

## Release 55.20 - Auto agency by default, VA residual income on cash, darker theme

- **Agency: Auto (best fit) by default** on every file - the agency giving the strongest qualifying result is used. You can still choose one by hand, and that choice is kept with the file. The Income Report names the agency actually used, never Auto.
- **VA income:** non-taxable income (VA disability, BAH, BAS, clothing) is grossed up 25% for the debt-to-income ratio under VA, as in the NMB guide and the Comprehensive calculator; **residual income now uses the cash actually received** - every gross-up, including grossed-up Social Security on the Other Income tab, is taken back out. Corrected the residual table: the Northeast row for loans of $80,000 and up had the Midwest figures; it is now $450 / $755 / $909 / $1,025 / $1,062. Matches the guide's worked example: $10,500 for the ratio, 45.24% DTI, $1,025 table x 120% = $1,230 required, $3,288 residual.
- **Darker theme:** every dark blue one step deeper (page, cards, inputs, header, lines) and a deeper button blue.
- **Fixed:** the Loan Suite summary row (total loan, payment, cash to close, DTI and the presets) showed as grey boxes with dark text - the Loan Suite's own button styles were winning. It now shows as designed in both looks.

## Release 55.21 - NYC municipal and MTA pay on the W-2 worksheet

- **New lines in the W-2 Earnings table** (the NMB guide's municipal / MTA section and the Comprehensive calculator's W-2 tab), in the existing layout: **shift / night / weekend differentials** and **swing / report / travel time** (variable pay, averaged with Other Income - lowest of YTD, YTD + 1 year, YTD + 2 years); **Less: retro / back pay in YTD** (a lump-sum union settlement is taken out of YTD base so it does not inflate the run rate).
- **Longevity / service increment ($ per year)** - a contractual step, added to the stated base as annual / 12.
- **Bonus paid once a year?** - Yes averages the two prior years over 24 months, because a mid-year YTD overstates a once-a-year bonus.
- Checked: the Comprehensive calculator's W-2 example ($7,443.33 base with longevity + $1,500 overtime + $294.67 differentials = $9,238.00) and the guide's MTA example with the $8,000 retro check entered separately ($8,794.67). All 57 NMB workbook cases still match.

## Release 55.22 - Schedule L liquidity test, Non-QM tab, AUS guideline library

- **Business liquidity test on Schedule L lines** (1065 / 1120-S): cash, receivables, inventory, government and tax-exempt securities and other current assets against payables, notes due in under a year and other current liabilities, for both years; quick ratio and current ratio. **Liquidity documented?** has a new **Auto - from the Schedule L test** choice (selected as soon as a Schedule L line is entered): a most-recent-year quick ratio of 1.00 or better uses the full K-1 ordinary income, otherwise it is limited to distributions (conventional). Files that used the old two totals keep them.
- **New Non-QM tab** (from the Comprehensive calculator): 12 / 24-month **bank statement income** (deposit ledger, ineligible deposits, fixed or CPA expense factor or personal account, ownership); **DSCR** (amortizing or interest-only, short-term-rental haircut, taxes, insurance, HOA; ratio, pricing tier, net cash flow); the **DSCR prepayment penalty** (5/4/3/2/1, 3/2/1, flat %, six months interest; 1-5 years; penalty-free allowance). Each counts in qualifying income only when Use is ticked; a negative DSCR cash flow counts as a debt.
- **VA residual income:** the 5% reduction for an active-duty or retired veteran or spouse near a military base.
- **Schedule E personal-use test:** a warning when personal-use days exceed the greater of 14 days or 10% of fair rental days.
- **AUS Findings:** a guideline library - how every income type is calculated, by agency (W-2 base and variable pay, NYC municipal / MTA, union, Freddie 1099, Schedules C / F / D, K-1 / 1120-S / 1065, 1120, liquidity, non-taxable gross-up, rental, asset depletion, VA residual income, Non-QM).
- **Checked against the Comprehensive calculator** (recalculated in LibreOffice): quick ratio 4.72 / 5.25 and current ratio 5.28 / 5.85; S-corp $9,416.67; bank statement $15,666.67; DSCR 1.03 with $3,581.43 P&I and $133.57 cash flow; every prepayment-penalty year in every structure; non-taxable gross-up $5,410; VA residual $3,288. Schedule C differs by $8.33 a month because the calculator uses the NMB workbook's mileage rate for 2023 ($0.26) where the Comprehensive calculator uses the IRS figure ($0.28) - the workbook's mileage table needs updating.

## Release 55.23 - Quick is the home page, with ZIP estimates and a renovation loan estimate

- **Quick is the home page** (index.html). The page list moved to pages.html; the page switcher reads Home, All pages, Doc Organizer, Income, Full Suite.
- **ZIP code -> estimates on Quick**, from the Loan Suite's own engine (now loaded on Quick): property taxes (the area's effective tax rate times the price), insurance (rate per $1,000 of value), closing costs from the state closing-cost profile (including New York mortgage recording tax) and cash to close. Taxes and insurance follow the estimate until you type your own figure.
- **Construction / renovation on Quick:** FHA 203(k) or Fannie Mae HomeStyle - renovation amount, contingency (10% by default), mortgage payment reserves (0-6 months), optional after-repair value and an estimating cushion. The same rules as the Loan Suite give the renovation financed, base loan, upfront MIP and estimated loan amount, with and without the cushion (HomeStyle stops at 95% of the after-repair value); the mortgage calculator then prices that loan.
- **Removed:** the fast wage-earner check at the top of the W-2 tab; the Full Suite workspace directory (the wide Open workspace buttons - Rule tables, Mortgage rates, Escrow, Contract & LE and the rest - which repeated the navigation and showed as a pale block in the dark theme); the Income Calculator's Mortgage Rates and Taxes & Escrow tabs (Loan Suite tools, still on the Loan Suite pages); the duplicate chip row on Full Suite. The Full Suite navigation band is dark in the dark theme.

## Release 55.24 - features moved, not removed

- **Mortgage rates (the daily survey and the suite baseline) and Taxes & escrow (tax proration and the escrow cushion)** stay in the Income Calculator: their tab buttons are gone and both open from the calculator's menu (top right). The same tools are on the Loan Suite's Mortgage Rates and Taxes & Proration pages.
- **The quick W-2 check** moved from the top of the W-2 tab to the bottom, folded - it still calculates and pushes to a W-2 worksheet.
- Only the Full Suite's wide Open workspace buttons were removed; every page they opened is in the navigation. The page list is at pages.html (All pages in the page switcher).

## Release 56.0 - one File page, documents across the suite, Non-QM in Other Income, live sync on

- **File is one page:** Quote first, then Setup, then - for a renovation loan - Renovation. Setup and Renovation open as you scroll down to them and fold away from their headers; they are the engine's own cards, so every field and check works as before. The Setup and Renovation pages stay for old links.
- **Loan holds Property, Max Mortgage and Mortgage Rates** (page navigation and the Full Suite's tabs). In the Full Suite, File and Loan open their first page when clicked. The Renovation / Max mortgage pill row is gone, and the File / Loan tab row keeps its contrast in the dark themes (it was pale text on a white bar).
- **Documents, everywhere:** one document library for every page (Loan Suite, Income Calculator, Quick, Doc Organizer), kept in this browser only. Sections: Income, Assets, Property, Loan & costs, Renovation, Credit, Non-QM. New document types: bank and retirement statements, gift letters, earnest money receipts, purchase contracts, LE / CD, fee sheets, mortgage statements (another property), appraisals, tax bills, homeowners and flood insurance, HOA statements, leases / Form 1007, contractor bids, credit reports, business bank statements and P&Ls. Each value read from a document has a destination; Send places it in that field now, or the next time the page that owns it opens. Income documents still go through the Income Calculator's worksheet reader.
- **Non-QM is part of Other Income:** an **Add Non-QM** button with Bank statement, DSCR and Profit and loss. Bank statements and P&Ls can be uploaded: OCR fills one month per statement (transfers in go to the ineligible column) and the P&L revenue, cost of goods sold, expenses and period, and the note compares the P&L's printed net income with the calculation. New P&L income: net profit over 12 or 24 months, times ownership.
- **Live sync on by default** between the Income Calculator and the Loan Suite, both ways and as you type: income goes to the suite, and the suite's loan (base loan, rate, term, MI rate, taxes, insurance, HOA) fills the calculator's PITIA. A Live sync switch is on the calculator; the suite's Sync button controls the same setting.
- **Draw inspection fee per draw:** Conventional HomeStyle $150, FHA 203(k) $375 (Loan Suite and Quick). Switching the program moves a default fee; a fee typed by hand is kept.
- **Mortgage Rates pulls Mortgage News Daily** when it is opened (at most every 4 hours; the button always pulls), dated with MND's own update date. The page is read through public relays (r.jina.ai first); if none answers, the last rates stay and the paste box still works.
- **Income Calculator:** opens on W-2 & Salary. With only Year 1 entered, the W-2 table shows the YTD earnings, the months and the monthly average, and the YTD + prior-year averages show "—" instead of dividing by months with no income. With earnings but no rate, Auto uses the YTD average (it used a $0 base) and the variance no longer reads "Consistent". Plain-text documents can be read.
- **Assets:** the Agency asset guidelines pop-up is gone; the Planning summary and the Asset statement OCR & large-deposit review are calculator cards.
- **Checked:** every input on every Income Calculator tab and on the Loan Suite pages (no script errors, no NaN); payments against independent formulas (FHA $482,500 base / $490,943.75 total / $3,225.15 P&I; conventional $2,128.97); DSCR, bank statement and P&L income; draw fees (3 x $375 = $1,125; 3 x $150 = $450); live sync in both directions with both pages open.
- **Open question:** monthly FHA MIP is figured on the total loan including financed UFMIP in the Income Calculator and on the base loan in the Loan Suite (for example $276.79 vs $272.03 a month), so DTI can differ by a few dollars between the two.

## Release 56.1 - Document Builder in the Income Calculator and the Full Suite

- **Document Builder** (Documents panel > Build a document, the Income Calculator's Documents tab, the Loan Suite's Documents pages): build, preview, print and save as PDF. Every builder starts from the loan file and keeps its own draft in this browser.
- **Addendum:** six styles - the classic Amendment to Contract of Sale (from the $400K master), a clean Arial version, numbered Addendum #__ that lists earlier addenda, Addendum to Purchase Agreement with a signature table, the fill-in Purchase and Sale Agreement form, and a formal addendum with recitals. Up to 4 buyers and 4 sellers (with "By:" for estates). Changes: price, seller concession, add or remove a purchaser, closing date, mortgage commitment date, appraisal, earnest money, repairs or credit, any other terms. Clauses: FHA 203(k) lender verbiage, HomeStyle, FHA amendatory clause, VA escape clause.
- **Concession calculator:** base price, concession in dollars or percent, optional price increase by the concession, maximum allowed concession by program, occupancy and LTV, and the state transfer tax (and NY mansion tax) before and after - from the Loan Suite's own tables (`assets/mt-data.js`, copied from the engine at build time). Sends the price and concession to the addendum or the Loan Suite.
- **Drop a contract** on the addendum: buyers, sellers, address, price (from/to), concession, deposit and contract date are read (OCR for scans).
- **Property search:** each builder can look the address up (OpenStreetMap) to fill city, state, ZIP and county, and open a Google search to confirm it.
- **Lease agreement:** four styles (six-section lease after the supplied lease, detailed residential, month-to-month, accessory unit / room), up to 2 landlords and 4 tenants, drop an existing lease to fill it, send the rent to the Loan Suite.
- **Contractor estimate** (line items by trade, overhead and profit, contingency, permits, deposit and draw schedule; classic or modern) and **profit and loss** (three layouts, certification and signatures; sends to Non-QM P&L income). **Pay statement** opens the existing pay stub generator.
- **Commitment letter** in the layout of the supplied commitment agreement, with the company, NMLS, mortgagee clause and contacts as fields (no lender names built in). Drop a lender's conditional approval: OCR fills the borrowers, loan number, amount, rate, price, value, program, purpose, occupancy, term, dates and property, and lists every condition with a checkbox, category, timing and editable text. Lender-internal items (funder, disclosure, underwriter tasks) start unticked; standard conditions can be added; a name in the conditions can be replaced throughout.
- **MI & renovation fees worksheet:** FHA MIP from the HUD table (base loan and total loan shown side by side), PMI, UFMIP, duration; 203(k) / HomeStyle renovation fees with the supplemental origination fee - matches the Loan Suite's renovation total.
- **Full Suite:** its Addendum and Lease buttons open the new builders; the earlier forms stay available as "Classic addendum / lease form".
- **Income report:** the worksheet pages look like the NMB wage earner calculator (gray sheet, heavy frame, dark section bars); in Auto mode the Method row and unused columns now show the method actually used ("Need 2 yrs to use this amt.").
- **Fixed:** scanned PDFs were not sent to OCR because the built-in reader returned long unreadable text (Documents panel and the Income Calculator's Documents tab); PDF pages now render for OCR even when the tab is in the background; PDF and OCR libraries load correctly on the Loan Suite pages.

## Release 56.2 - open-ended document builders, concession calculator with transfer tax, six contractor estimates, OCR in every builder

- **Free-form fields in every builder:** dates are typed as you like ("3/15/2026", "March 15, 2026", "on or before April 30, 2026", "TBD") with a calendar button beside each; phrases print exactly as typed. State, residence type, rent due day, utilities, loan program, occupancy, loan type, lien, purpose, accounting basis, trade and unit fields take any text with a list of suggestions. Each Property block adds **Address exactly as it should print** (lot and block, a/k/a, unit wording) that replaces the composed address in the document.
- **Seller concession calculator:** an editable **purchase price basis**; the concession is typed as a **percent or a dollar amount and the other box follows** (the percent is of the final price, and whichever you typed stays fixed when the price changes); **Add the concession on top of the price** checkbox (unticked: included in the price); **Include transfer tax** checkbox with an editable rate (blank uses the state table), who pays (table, seller, buyer or 50/50), and **Raise the price to cover the seller's added transfer tax** so the seller nets the same; rounding of the new price; and a **New purchase price** you can type over, with "Use the calculated price" to go back. The side panel shows price change, concession, transfer tax before and after, seller net before and after, and the program's concession limit. Example: $400,000 basis, 3% on top, NJ 1% seller-paid transfer tax → $412,500 price, $12,375 concession, seller nets $396,000 either way.
- **Every addendum section is editable:** a **Wording** panel lists each section the addendum prints (price, concession, transfer tax, parties, dates, deposit, appraisal, repairs, 203(k) / HomeStyle / FHA / VA clauses) for rewording, with Reset; the opening and closing lines are editable too. New optional sections: **who pays the transfer tax** and **concession shown as a percent**.
- **Edit on page:** type straight onto the document in the preview before printing or saving the PDF, in every builder.
- **Six contractor estimate versions** in a dropdown: classic proposal, modern itemized, detailed bid (quantity, unit, unit price), renovation loan bid for 203(k) / HomeStyle (program, lender, consultant, draw schedule, contractor certification), one-page lump-sum bid, and proposal letter and contract. **Sample scopes** (kitchen, bathroom, roof, cosmetic refresh, exterior, full renovation) fill or add lines; new sales tax on materials, start date, time to complete, warranty, opening and acceptance wording.
- **OCR in every builder:** besides the contract, lease and approval drops, the contractor estimate reads a bid (company, phone, email, license, estimate number, date, customer, job site, each priced line, permits, and checks the bid total against the lines), the profit and loss reads a P&L (business, period, basis, income, cost of goods and expense lines), and the MI & renovation worksheet reads an MI quote, Loan Estimate, fee sheet or renovation budget (price, value, loan, term, MIP / PMI rate, UFMIP, renovation cost, contingency, draws, inspection and title fees, consultant, payment). The lease reader now also reads the term dates; a dropped contract with a changed price keeps both prices.
- Drafts from 56.1 carry over (the old concession value and "raise the price" choice become the new boxes).

## Release 56.3 - address suggestions on every address box; every document fits on one page

- **Address suggestions as you type** (assets/mt-addr.js) on every property and address box across the suite: the Loan Suite's property address (a pick fills the street, city, state, ZIP and New York county), the Income Calculator's property address, Schedule E and rental property, employer and other address boxes, and every document builder (the Property blocks fill street, city, state, ZIP and county; landlord and tenant mailing addresses, company and business addresses fill a full line; the commitment letter's two-line addresses fill street and "City, ST ZIP"). Where an address box has City / State / ZIP boxes beside it, they are filled too. Keyboard: arrow keys and Enter; Escape closes.
- Suggestions come from Photon (photon.komoot.io, OpenStreetMap data), US addresses only, ranked by the words you typed and leaning toward the loan file's ZIP. What you type in an address box is sent to Photon after a short pause; **Turn off suggestions** in the list (or in a builder's Property block) stops that, and the choice is kept in this browser. Addresses OpenStreetMap does not know can still be typed in full.
- **One page:** the addendum, lease, contractor estimate, profit and loss and MI worksheet fit on one page - a long page first gets narrower margins, then its text is scaled down evenly (the bar over the preview says by how much). Print and Download PDF produce that one page. Below a readable size (66%) the document keeps its length and the bar says how many pages it runs; the commitment letter, a multi-page lender form, stays at full size. **Fit on one page** can be unticked.
- Addenda with more than four signers put buyers and sellers side by side, and the fill-in style's large type steps down for long terms, so a 4-buyer, 4-seller addendum with 203(k) and FHA wording fits on one page in all six styles.
- Fixed: the Income Calculator rebuilds its panels as you type, which dropped the cursor from the property address box; the suggestion list now follows the rebuilt box and puts the cursor back.

## Release 56.4 - pay statement in the Document Builder, logos, two more styles for each builder

- **The pay stub generator is now the Document Builder's Pay statement**, in the Income Calculator and the Full Suite (the calculator's Pay Statement tab and the Loan Suite's Pay Statement button open it). It keeps the federal (Pub 15-T), New York State, NYC / Yonkers, FICA, SDI and Paid Family Leave withholding and the editable 2026 rate table, and adds: hourly or salary pay; any number of other earnings (commission, bonus, tips…) and after-tax deductions; **another state at a flat rate** with its own disability or local line, or no state tax; employee department and direct-deposit account (last 4); check / advice number; **three layouts** (classic, modern, compact stub); **OCR** of a dropped pay stub (employer, employee, dates, frequency, rate, hours, overtime, bonus, commission and year-to-date earnings, with the rebuilt gross checked against the stub's); and **Send to the Income Calculator employment record** - from the Full Suite it is applied the next time the Income Calculator opens.
- **Fixed:** for salaried pay, the old generator figured the hourly rate as if a period's hours were weekly hours, so a bi-weekly salary's overtime came out at half rate. The pay statement uses salary per period divided by the period's hours. Without overtime the results are unchanged to the cent.
- **Logo** on the pay statement, profit and loss and contractor estimate: upload a PNG, JPG, GIF, WebP or SVG (resized in the browser and kept with the draft), choose small to extra large, and place it left of the name, centered above or top right. The last logo uploaded is offered to the other builders.
- **Two more styles in each builder:** addendum - **Rider to Contract of Sale** with initials beside each paragraph, and a **modern contract amendment** with a table of changes and signature boxes; lease - a **one-page short form** and a **modern lease** with a key-terms table; profit and loss - **annualized** (monthly average and 12-month figures) and **comparative** (this period against a prior period, with change in dollars and percent; prior amounts are entered beside each line); contractor estimate - **grouped by trade** with subtotals and a summary, and a **quote / invoice** with quantity, unit price, a totals box and the deposit due.

## Release 56.5 - gift letters, tenant address choices, faster address matches

- **Gift letter builder** (Document Builder, Income Calculator and Full Suite) with four types: **Conventional** ("a gift … in an amount of up to $"), **Government** (FHA / VA / USDA - an exact amount, with an optional "not a loan, not borrowed" statement), **Full** (with the source of funds: bank, account type, account number, bank address, date transferred and where the funds went) and **Gift of equity** (donors are the legal owners, sales price and equity credited, borrower and donor details side by side). Choosing a type turns on its usual sections, and **every section can be turned off**: opening line, no-repayment line, source of funds, relationship, donor address and phone, borrower address and phone, legal-owner and price statements, the certification note, donor and borrower signature lines and the footer.
- Up to **4 borrowers and 4 donors**, each donor with relationship (a list of common relationships, or type any), address (with address suggestions that fill city, state and ZIP), phone and email; any number of extra statements; every sentence rewordable; a logo; the letter date and footer are optional. OCR reads a dropped gift letter (type, amount, borrowers, donor, relationship, address, phone, property, bank, account and transfer date). The letters follow the common industry wording; lender names and form numbers are left off.
- **Lease:** each tenant has **"Address is the subject property"** (the tenant's address prints as the premises) and **"Leave the address off"** (the address line is dropped) checkboxes, in every lease style.
- **Address suggestions match known addresses instantly:** the loan file's property, the document builders' properties, addresses picked before and full addresses typed into an address box are matched on every keystroke without waiting for the network (tagged "Loan file", "Document builder", "Used before", "Typed before"); OpenStreetMap results join them, now after 0.2 seconds and from the third character.
- The MI & renovation worksheet's program is a typeable box (FHA, FHA 203(k), Conventional, HomeStyle, VA, USDA or anything else). Choices that drive a calculation - pay frequency, filing status, the state tax table, lease type and each builder's style - stay as lists.

## 2026-11-12 - everything released today (56.6 to 57.12)

The release entries below have the details. In short:

- **56.6 - documents:** documents print and save as PDF without cut-off text, with page layout and margin choices. Export waits for the last edit, and a screenshot can be pasted into any document reader.
- **56.7 - search and builders:** search on every page and dates in words. Schedule C and Loan Estimate drafts. Lease sections can be edited and removed, there are two new lease layouts, and contractor draws can be removed. A commitment letter can be made from a pasted or screenshotted conditions list, with an email of the checked-off conditions.
- **56.8 - Simple quote screen:** the Simple quote screen opens inside the Full Suite, with a Simple | Advanced switch, and the PDF libraries load only when needed.
- **56.9 - Advanced view:** a tighter Advanced view, with a "← Simple" button always in reach.
- **57.0 - the v57 calculation goes live:**
  - The Loan Suite runs the v57 calculation: cash to close includes any amount the loan cannot cover, seller credit is capped, draws add up to the cent, and blank fields mean "calculate".
  - Saved scenarios are converted once, with a rollback copy.
  - Excel and Google Sheets rows paste into builder lists, pastes of any length work, and OCR on screenshots is better.
  - New commitment-letter and income-report layouts.
  - A Simple Income Calculator, which keeps Other Income, VA and Assets in Advanced.
- **57.1 - checked against the NMB Income Worksheet:**
  - The Income Calculator matches the workbook on 29 of 29 test cases.
  - Fixes: whole-day counts for 1099 and union-worker income, the gross-up rounded down to the cent, and DU Refi Plus using the most recent year.
  - Added a self-employment loan type and a choice of mileage table.
  - New NMB Income Worksheet report layout.
- **57.2 - more NMB pages:** Union Worker W2, Freddie 1099 and Retirement Income pages in the NMB report.
- **57.3 - commitment letters:** an approval letter layout ("Congratulations") and an underwriting conditional approval layout (lender grid, conditions in PTA / PTD / PTF / AC / PTP boxes); conditions keep their stage; a button that makes the conditions list to paste into an email or tick off.
- **57.4 - one Documents page:** the Doc Organizer holds the library and OCR, paste box, income document reader, Document Builder and organizer; the Income Calculator's Documents tab opens it. Conditions can be exported (.txt / .csv / .json, or checked-off only into a text box) and checked or unchecked all at once, internal or external.
- **57.5 - scanned approvals and two new builders:** multi-page scanned approvals read in full (OCR headings and grid); company, NMLS and contact details remembered and suggested; letter of explanation builder (21 kinds, approval / bank statement / credit report drops); CPA / tax preparer letter builder (5 styles with logo).
- **57.6 - hotfix:** scanned PDFs read on every page. Choosing a PDF no longer swaps the real reader for a text-only one, and the original scanned pictures are OCR'd directly.
- **57.7 - navigation and tools:** "All pages" in the top bar instead of the bottom bar; Full Suite Simple opens Documents / Rates / Property / Max mortgage below on demand; property details (flood zone, census tract, building data); recent borrower names; letter formatting options; three more CPA styles; contractor labor / materials split.
- **57.8 - hotfix:** the bottom-right page bar is back (the top-bar "All pages" is removed); faster condition ticking, 203(k) / HomeStyle / income / asset / credit / property check boxes and a borrower email pop-up; loan officer / company NMLS and underwriter read from approvals; property sites side by side with a map in the panel; more dates in words; bold / italic all or none, CPA fonts, sentence case and small caps, remove underlines; OCR and document timeouts.
- **57.9 - property links:** Redfin goes to the property page; FEMA map opens the current flood viewer with the address copied.
- **57.10 - Property page and signatures:** a Property page (on every page's bottom bar) with public records for New York, New Jersey, Florida and the big California counties beside Street View, satellite and flood maps; a signature maker (20 handwriting styles, drawn, PNG / SVG / photo, initials) and signatures with an e-signature frame option on every document builder's signature lines.
- **57.11 - handwriting pen:** our own pen engine writes typed text by hand (20 styles traced to single pen strokes) with speed, legibility, stroke width, opacity, sloppiness, fade and uneven-ink controls; PNG or vector SVG; a Handwriting page.
- **57.12 - PNG / SVG to signature:** any PNG, SVG, JPG or photo becomes a signature with no background (background colour found automatically, specks cleaned, ink recolourable), from the builder's Signatures section.
- **Behind the scenes, with no change to the site on their own:**
  - The 56.5 calculation was recovered into readable TypeScript (src/) and gives identical results on 3,000 scenarios.
  - Engine fixes D1-D5 were written with tests.
  - A shared scenario model (schema 57) handles migration, IDs and import errors.
  - The deploy step now installs its build tools before testing and publishes without them.
  - Reports for v57 phases 1-5 are in docs/v57/.

## Release 56.6 - documents print and save as PDF without cut-off text, page layout and margin choices, paste a screenshot into any document reader

- **No more cut-off pages.** Long documents used to be photographed as one tall page and sliced every 11 inches, which could split a line of text and dropped the margins on later pages. The Document Builder now sets documents out on real pages before printing or saving: breaks fall between paragraphs, table rows (the table header repeats on the next page), list items (numbering continues) and signature lines; headings stay with what follows them; every page keeps its margins; multi-page documents get "Page 1 of 3" numbers. Preview, Print and Download PDF show the same pages, and each PDF page is exactly one letter-size sheet.
- **Layout choice** above the preview, for every document type: **Fit on one page** (as before - narrower margins, then the text scaled evenly to a readable minimum; a document that still does not fit is now set out on proper pages with full margins instead of running off the page) or **Proper spacing - as many pages as needed**.
- **Margin choice:** Document default, Narrow (0.5 in), Normal (0.75 in) or Wide (1 in) on every side, including documents with a full-width colour header. The choices are remembered in this browser.
- **Export waits for your last edit.** The preview rebuilds a moment after each change; Print and Download PDF now finish that rebuild first, so a value typed just before clicking is always in the output (it could previously export the earlier version).
- **Paste a screenshot** into every document reader: the Document Builder's drop zones (contract, lease, approval, contractor bid, profit and loss, MI quote, pay stub, gift letter), the shared document library, the Income Calculator's Document Import, Non-QM and asset statements, the Loan Suite's document pages and the Doc Organizer. Each has a **Paste screenshot** button, and **Ctrl+V / Cmd+V** with an image on the clipboard goes to the reader last used (or the one on screen). Readers that take images get the image; readers that take only PDF or text get the screenshot's text, read with OCR first. A file copied from the computer can be pasted the same way. Ordinary text pastes into fields are unchanged.

## Release 56.7 - search everywhere, relative dates, Schedule C and Loan Estimate drafts, editable lease sections, commitment letters from a conditions list

- **Search on every page** (Ctrl+K / Cmd+K, or the Search button at the bottom): pages, Income Calculator tabs, document builders and their layouts, sample estimate scopes, and on the open page every section, field and drop-down option. Choosing an option sets it (and says what it was); choosing a field opens its tab or folded section and puts the cursor in it; a builder or page on another page opens there.
- **Dates in words:** any document builder date takes Today, Tomorrow, Yesterday, "30 days ago", "3 months back", "in 2 weeks", "2 years from now", +30d / -3m / +1y, next / last month or year, end of month, end of next month, first of next month. It turns into a date when you leave the box.
- **Lease term:** a fixed-term lease has a Term choice (1 year, 6, 18, 24 or 36 months, or custom). The end date is the day before the same date that many months later (1 year from 3/1/2026 ends 2/28/2027) and follows the start date; typing an end date by hand switches the term to Custom.
- **Last 3 versions kept** for each document: saved when you switch documents, close, print, save a PDF, refill or start over, and 20 seconds after edits. Versions restores one (the current one is kept too).
- **Fill from** the loan file or any saved scenario, on the Loan Suite pages and the Income Calculator (which loads the calculation engine when needed).
- **Schedule C analysis** (new builder): lines 31, 12, 13, 30, amortization, meals and non-recurring income, plus business miles at the depreciation rate; two years averaged, or the most recent year when income declined (by the years entered, whichever column they are in); ownership share; read from a return or pulled from the Income Calculator. **Loan Estimate draft** (new builder, marked DRAFT): sections A-H from the loan file or a fee sheet, every line editable, add or remove lines, cash to close from the same figures.
- **Leases:** two more layouts - **numbered clauses with tenant initials on every page**, and **check-one options** with an optional landlord's agent, notary acknowledgment and security deposit receipt. The clause wording was written for this suite following the structure of the sample leases; no layout names a state (deposit and governing-law wording refers to the law where the premises is located). **Every section of every lease layout** can be left out, renamed or reworded (with {rent}, {deposit}, {start}, {end}, {tenant} and other values filled in), put back to the standard wording, and you can add your own sections.
- **Contractor estimates:** the payment / draw schedule can be left out entirely, the deposit line disappears at 0%, and "Set each draw myself" lets you name each draw, give it a share of the balance (blank shares split the rest), and remove any draw. The Terms heading is left off when there are no terms.
- **Commitment letter from a conditions list:** paste the condition rows copied from your loan system or a spreadsheet (with the header row), or drop or paste a screenshot of the list, and each row becomes a condition - category, borrower-facing wording, internal note, prior-to-docs or at-closing, and "Received / cleared" from the status column. Lender-internal rows (approval, disclosures, funder, escrow) start unticked. Each condition has a **Received / cleared** box. **Email the conditions** opens your email program with the still-needed items unchecked and received items checked off (a long list is copied for pasting); **Copy for email** puts a table with check boxes on the clipboard for Outlook or Gmail; **Copy as spreadsheet rows** gives tab-separated rows for Excel.
- **Pasting:** each reader also has **Paste text / several** - a tray that gathers several screenshots and pasted text (an email, a web page) and reads them in order into one file for readers that take one. Pressing Ctrl+V with text while a builder or the document library is open (and no field is selected) opens the tray with that text. Windows Snipping Tool (Win+Shift+S) and Mac clipboard screenshots paste with Ctrl+V / Cmd+V. The gift letter reader also understands typed labels such as "Donor:" and "Relationship:".
- Tested in the browser: relative dates and the lease term; versions; Fill from on the Income Calculator; Schedule C both year orders; Loan Estimate lines and totals; every lease layout, leaving every section out, rewording, custom sections, the initials line; draw schedules in all estimate layouts; the conditions rows from a real export and a rendered screenshot; email and copy text (clipboard stubbed - no email was sent); all 10 builders and their layouts with no errors. Not tested: a real low-resolution screenshot of a full conditions grid (OCR on small text may miss rows - pasting the copied rows is the reliable route), and the mail link opening a real email program.

## Release 56.8 - the Simple quote screen in the Full Suite, and lighter pages

- **Simple | Advanced in the Full Suite.** The Full Suite and the Loan Suite File page now open on the Simple quote screen:
  - **What it shows:** seven sections, the live summary, assumptions in use, and every check.
  - **One scenario:** it works on the suite's own scenario and calculation, so the two views always agree.
  - **Advanced** is the full suite, as before.
  - **Section tabs:** the suite's section tabs lead the Simple screen. File, Renovation, Loan, Housing, Costs, Underwriting and Results go to their Simple section; Documents, Rates, Property and Max mortgage open the full suite on that tab.
  - **Default:** each fresh visit opens Simple; the choice is kept while the tab stays open.
- **The amount a loan cannot cover is shown.** The classic calculation leaves it out of cash to close. The Simple screen works it out and says "plus $X not financed (not in this figure)" until v57's calculation, which includes it, replaces the classic one.
- **Loaded when used:**
  - **Libraries:** the PDF writer and reader (about 0.9 MB from the CDN) load only when a PDF is made or read, not on the first click.
  - **Document Builder:** loads on first open (a 4 KB stand-in keeps its buttons working).
  - **Lookups:** ZIP and census lookups run only when a ZIP is changed, not when a page opens.
- **Scanned PDFs read properly in the Loan Suite readers.** A PDF waits for the real PDF reader instead of being handed to a text-only stand-in. The libraries also no longer get captured by the suite's module loader.
- **Less polling:** the document center and builder no longer re-check the page every 1.5 seconds.
- **Assets:** the Simple screen shows blank assets as "not entered", not "calculated".

## Release 56.9 - a tighter Advanced view, with the way back to Simple always in reach

- **← Simple** is now the first item in the full suite's section tabs. The tabs stay under the top bar while you scroll, so the switch back is always one click away (the top-bar Simple | Advanced switch stays too). Switching either way opens at the top of the page.
- **Tighter Advanced view** (only while Advanced is showing; Simple and the other Loan Suite pages are unchanged):
  - The row of pills repeating loan, payment, cash to close, DTI and rate is gone; the four summary cards just below show the same figures.
  - The colour legend at the bottom is gone; Simple labels where each figure comes from.
  - The scenario picker and its name box share one row on wider screens.
  - The toolbar no longer shows a scrollbar.
  - The content starts higher on the page.

## Release 57.0 - the Loan Suite runs the v57 calculation; spreadsheet pastes, better OCR, a Simple Income Calculator

- **The v57 calculation is live in the Loan Suite** (every page, Simple and Advanced):
  - **Cash to close** now includes any amount the loan cannot cover, with the reasons, instead of leaving it out.
  - **Seller credit** is applied only up to the closing costs; the rest is shown as unused, not used toward the down payment.
  - **Draws** add up to the cent.
  - **Missing assets** read "not entered", not "PASS by $0".
  - **Blank means "calculate"** in override fields, and a deliberate $0 can be entered in Simple. FHA MIP 0 is rejected with the reason.
  - **Saved scenarios** are converted once when the page opens, and the original is kept in the browser as a rollback copy.
- **Spreadsheets:**
  - **Rows into lists:** rows copied from Excel or Google Sheets and pasted into a line of a builder list (contractor estimate, Loan Estimate lines, profit and loss, pay statement, draws) become one line each. A header row is skipped and dollar amounts are read.
  - **Text, not the picture:** Excel also puts a picture of the cells on the clipboard; the text is used now, not the picture.
  - **Any length:** text pastes of any length work, and the document library keeps up to 1,000,000 characters of text per document.
- **Better OCR for screenshots and photos:**
  - **How:** images are enlarged, given more contrast, and dark screens are flipped before reading. Columns keep their spacing, and an unsure reading is read again as one block.
  - **Result:** on a small, dark, compressed screenshot of a condition grid, 8 of 18 words were read, up from 0 before; on a blue grid, 14 of 18, up from 3.
  - **Where:** the Income Calculator and the document library use the same reader.
- **Commitment letter layouts:** conditional approval letter (one page), conditions checklist (status table with received items checked off), and modern commitment (key terms, conditions by category, acceptance), alongside the full agreement.
- **Income report pages:** an income calculation worksheet (one page, in the format of the mortgage-insurer calculators) and a transmittal summary (stable monthly income, proposed payments and ratios, 1008 style).
- **Income Calculator, Simple | Advanced:**
  - **Simple** keeps everything except Other Income, VA Income and Assets; every fresh visit opens Simple.
  - **Hidden income:** amounts in those sections still count, and a note says so.
  - **Faster start:** the PDF libraries (550 KB) load only when a report or PDF is made, so the page is ready in about half the time (74 ms against 144 ms in the same browser).

## Release 57.1 - Income Calculator checked against the NMB Income Worksheet; NMB worksheet report layout

- **Checked against the NMB Income Worksheet (01/29/2025)** - tests/nmb-parity.js writes the workbook's formulas out on their own and runs them against the calculator: 29 of 29 cases match to the cent.
  - **Covered:** W-2 rules, Schedule C/F/D, DU Refi Plus, the 1120-S, 1065 and 1120 sections, the conventional, FHA owner-occupied, FHA non-owner and VA rental sheets, Freddie 1099, union worker and the non-taxable gross-up.
- **Fixed to match the worksheet:**
  - **1099 and union-worker day counts** are whole days. A daylight-saving hour had shifted the Freddie 1099 figure by $0.41.
  - **Non-taxable gross-up** is rounded down to the cent, as the worksheet does.
  - **DU Refi Plus** uses the most recent year only (Schedule C and business returns).
- **Added from the worksheet:**
  - **Loan type for self-employment** (Conventional / FHA / VA / DU Refi Plus). FHA leaves out the lines the worksheet drops, such as meals, business use of home and amortization, and warns when income fell 20% or more.
  - **Mileage table choice.** The default is the IRS business-mileage depreciation rate for each tax year (2019-2025). The worksheet's own table, which runs one year behind the IRS rates, can be chosen instead.
- **NMB Income Worksheet report layout:** a new option in the report picker. It draws the workbook's pages with their column widths, row heights, merges, fonts, fills, borders and number formats (tools/nmb/extract.py reads them from the .xlsm, and no macros are run), then fills them with the calculator's figures. The PDF and JPEG downloads include these pages.
  - **Pages:** Wage Earner (one per job), SE & Other Income (one per business), Conventional Rental (five properties a page), Rent - FHA Owner Occ., Rent - FHA NOO & VA, Rent - Purchase (lease / 75%) and the Quick Ratio Test.
  - **Not drawn as their own pages yet:** the Union Worker W2, Freddie 1099 and Retirement sheets. They were added in 57.2.
  - **PITIA:** the Rental sheet's itemized PITIA rows are hidden in the workbook, and the calculator keeps one PITIA figure.

## Release 57.2 - Union Worker, Freddie 1099 and Retirement Income pages in the NMB worksheet report

- **Three more NMB Income Worksheet pages**, drawn from the workbook's own sheets like the others:
  - **Union Worker W2:** when W-2 jobs are combined with the union-worker method. Each job's YTD, prior-year and two-years-prior totals go on one row (up to six), followed by the three income trends and the lowest one, which is used.
  - **Freddie 1099:** one page for each 1099 / contract entry that uses the YTD + prior-year method. It shows the YTD trend, the YTD + prior-year trend and which one is used.
  - **Retirement Income:** Social Security, pension and annuity / IRA rows, plus up to four other income entries a page, listed by name underneath. Each row shows its gross-up percentage and amount, and the grossed-up total matches the calculator.
- Cells the workbook leaves unformatted, such as the 1099 sheet's "income to be used" line, take the style of the line above them.
- Asset version 57.2.

## Release 57.3 - two more commitment letter layouts and a conditions list button

- **Approval letter layout ("Congratulations"):**
  - Your logo, the date and loan number, the property, and one paragraph with the program, price (or value on a refinance), loan amount, LTV, rate, lock status and expiry date.
  - The LTV is worked out from the loan and the lower of price and value unless you enter it.
  - The kept conditions follow (optional), then "Subject to final underwriting approval" and the loan officer's signature block with NMLS numbers.
  - An equal housing footer, which you can edit.
- **Underwriting conditional approval layout:**
  - **Page 1:** the lender's grid (broker, lender, borrower and credit scores, underwriting dates, subject property, lock), the loan information table (program, purpose, LTV/CLTV, ratios, income, PITI, obligations, impounds) and the underwriter sign-off.
  - **Page 2:** Section 2, with each condition in its Prior to Approval, Prior to Docs, Prior to Funding, At Closing or Prior to Purchase box.
- **When each condition is due:** conditions now keep their PTA / PTD / PTF / AC / PTP stage from the approval or a pasted grid. Each one has a stage dropdown, and the checklist, spreadsheet copy and email use it.
- **Reading a dropped approval** now also fills credit scores, ratios, income, obligations, LTV, property type and units, document and impound type, qualifying rate, lock expiry, underwriter, lender contact, phone and fax, and the program name. "No Cash-Out Refinance" is read as rate/term, not cash-out.
- **Make the conditions list:** builds the kept conditions as text to paste into an email or a document.
  - **Styles:** check boxes (☐ / ☑), numbered, bullets or plain.
  - **Options:** grouped by when each is due, with or without received items.
  - **Ticking off:** a check box beside each condition marks it received, and the list and the letter update.
  - **Copying:** Copy the list (text, with a check-box version for Outlook and Gmail) and Copy as check-box table sit beside the existing Email the conditions and Copy as spreadsheet rows buttons.
- The commitment letter has the logo upload the other builders have.
- **Builder updates now reach every browser:** since 56.8 the pages loaded the document builder with a fixed cache key, so a browser that had cached it could keep showing an older builder (without the 57.0 and 57.3 layouts). The build now stamps the builder and its loader with each release number.
- Asset version 57.3.

## Release 57.4 - one Documents page; condition export and check / uncheck controls

- **Documents page:** the Doc Organizer is now the one place for documents. Its sections:
  - **Document library & OCR:** the shared library, inline.
  - **Paste box:** takes text, rows copied from Excel or Google Sheets, screenshots and files.
  - **Income documents:** files saved here open in the Income Calculator's reader.
  - **Document builder:** every builder, one click each.
  - **Organize & download:** the existing rename, split, combine and ZIP tools.
  - **Where reviewed values go:** Loan Suite fields to the Loan Suite, income fields to the Income Calculator. They're placed when that page next opens.
  - `doc-organizer.html?build=commit` opens a builder directly, and `?section=paste` jumps to a section.
- **Income Calculator:** the Documents tab, the "upload a document" links and the load menu now open the Documents page. The calculator keeps its document review panel for documents handed over from that page.
- **Commitment letter conditions:**
  - **Check / uncheck:** Check all, Uncheck all, Uncheck all internal, Uncheck all external, Check all internal, Check all external.
  - **Received:** Mark all kept as received, and Uncheck all received.
  - **Internal or external:** each condition shows an "Internal (lender task)" box you can change. A count of each kind sits above the buttons.
  - **Export:** "Which conditions" picks kept, checked off (received), still needed, external only, internal only or every condition. The list box can be edited before copying.
  - **Downloads:** .txt (as shown), .csv for Excel (status, kept, internal, when, category, condition, note) and .json.
- **Cache keys:** every page now loads the shared scripts (document library, paste, search, address and the builder loader) under the current release number. The Doc Organizer had still been loading the 56.1 document library.
- Asset version 57.4.

## Release 57.5 - scanned approvals read in full; your details remembered; letter of explanation and CPA letter builders

- **Hotfix - scanned underwriting approvals (Encompass "Underwriting Conditional Approval"):**
  - **Several pages at once:** the drop boxes take several files (each page's screenshot or scan) and read them in order as one document.
  - **Stage headings:** OCR reads "(" as "{" in the stage headings, so Prior to Approval, Prior to Funding and At Closing were missed. All five stages are found now.
  - **The grid:** OCR reads it column by column (labels first, then values). It's now read by the values' shapes: loan number, lender, branch address, contact, phone and fax, approval date, processor, program, purpose, loan type, occupancy, term, doc type and impounds.
  - **Test file:** a 7-page FHA 203(k) approval read as 100 conditions across PTA / PTD / AC / PTP. Both borrowers and their credit scores came through, plus every loan figure.
- **Your details, remembered:**
  - **Saved fields:** company, NMLS numbers, branch address, phone, mortgagee clause, loan officer, processor and underwriter contacts are saved in this browser as you type them.
  - **Reuse:** each new commitment letter starts from them, and a read approval fills only what it doesn't have.
  - **Suggestions:** every value used before is suggested on those fields.
  - **Processor contacts:** the processor's phone and email are filled only for the same processor.
- **Letter of explanation builder:**
  - **21 kinds of letter:** large deposits, payments on a bank statement, credit inquiries, address discrepancy, employment gap, employment change, remote work, rent-free (signed by the host), rent history, occupancy, reason for the move, cash-out purpose, business purpose, divorce, late payments, name variations, access to business funds (signed by the co-owner), EMD source, dependents, permission, and your own.
  - **Layouts:** four (plain, RE: line, formal, modern table).
  - **Wording:** generated for each kind and fully editable.
  - **Drag and drop:**
    - An approval lists every explanation its conditions ask for. "Write this one" picks the kind and fills the names or addresses the condition quotes.
    - A bank statement fills the deposits table.
    - A credit report fills the inquiries table.
    - It can also list the explanations from the commitment letter's conditions.
- **CPA / tax preparer letter builder:**
  - **Five styles:** firm letterhead with "based upon the records available to us", certification letter, side-band letterhead, modern facts table, and brief. Every style takes your logo, and you pick the accent color.
  - **Statements you can switch on or off:** years preparing the returns, ownership, start date, prior filing type, good standing, current on taxes, use of business funds, account access, stable and ongoing, debts paid by the business, extension filed, the explanation the lender asked for, the mortgage-purpose disclaimer, plus your own statements.
  - **From other places:** businesses from the Income Calculator, and the CPA conditions from an approval, with "Answer it" turning on the matching statements.
  - **Preparer details:** an earlier letter from the same preparer fills the name, firm, address, phone, fax, email and PTIN.
- Asset version 57.5.

## Release 57.6 - scanned PDFs read on every page (hotfix)

- **The bug:** on pages without the newer library loader (the Documents page among them), choosing or dropping any PDF replaced the real PDF reader (pdf.js) with an older text-only stand-in. A scanned PDF, such as an Encompass underwriting approval, then gave "No text could be read". Fixed in two places:
  - The stand-in is never used while the real reader is available.
  - The shared reader always uses the real pdf.js, and loads it if needed.
- **Scanned pages:** the original scan inside the PDF is now read directly, which is sharper and faster than drawing the page.
  - **If the page draws blank:** it's drawn a second way.
  - **If OCR returns nothing:** the OCR engine is restarted and the page read again.
  - **If it still fails:** the message says which step failed, not just "try a clearer scan".
- **Builders:** the document builders load the shared reader before reading a PDF or picture, and never read a PDF as plain text.
- **Cache keys:** every shared script on every page now carries the release number, including loan-ux.js, which had none.
- **Tested:** the 7-page scanned commitment PDF, dropped into the commitment letter on the Documents page, read in 42 seconds: both borrowers, the loan number, and 100 conditions across PTA / PTD / AC / PTP.
- Asset version 57.6.

## Release 57.7 - page navigation in the header, Simple sections on demand, property details, letter formatting

- **All pages, at the top:** the bar at the bottom of every page is gone.
  - Each page's top bar now has an "All pages" button that slides out a row of every page: Home, Full Suite, Loan Suite, Income Calculator, Documents, Renovation, Quick income, All-in-one and Every page.
  - On the home page the button sits beside "Mortgage Suite  Quick".
  - The row stays on screen on narrow windows.
- **Documents page header:** it now has the same "MORTGAGE SUITE | Documents" top bar as the other pages, with a page title under it.
- **Full Suite, Simple:**
  - **Opening below:** Documents, Rates, Property and Max mortgage open their section below the Simple screen, loaded only when clicked. The Simple screen and its live summary stay in place.
  - **Hidden while open:** the suite's own top bar, figures and summary rail.
  - **The bar above it:** "Open in Advanced" or "Close".
  - **Labels:** the buttons show ↓ instead of ↗.
- **Addresses and property details:**
  - **Second lookup:** when the type-ahead search finds fewer than two addresses, OpenStreetMap Nominatim is searched too.
  - **Suggestion list links:** USPS ZIP lookup and "Property details".
  - **Property details:** shows the flood zone (FEMA), county / FIPS, census tract and block (FCC), and building data from OpenStreetMap where mapped. Beds, baths, living area, year built, lot, taxes, HOA and style are entered by you and kept per address in this browser. Links open Zillow, Redfin, Realtor.com, Google and the FEMA map.
  - **In the document builders:** each Property section has a Property details button.
  - **Borrower names:** the last 10 names are suggested on borrower name boxes. Addresses (up to 40) and your saved details were already remembered.
- **Letters of explanation and CPA letters, formatting:** font, text size, line spacing, letter case (as typed, all lowercase, ALL UPPERCASE, Title Case), justified or centered paragraphs, and options to remove all bold or italics.
- **CPA letters, three more styles** (eight in all), from the sample letters:
  - Ownership & liquidity, with a "Re:" block of the client and businesses and a footer address bar.
  - Good standing & wages, with a logo box left and the preparer right, plus a new owner-wage statement.
  - Return transmittal, with the returns prepared and "no balance due".
- **CPA letters, other additions:** a sign-off choice, and other businesses for the Re: block.
- **Contractor estimate, labor / materials split:** re-split every line by a labor % (labor typically 60-75%, materials 25-40%), or add a lump-sum total as a split line. The current labor / materials share is shown.
- **Cache keys:** the Simple-screen bundles' cache keys now include a hash of their content, since quote-embed.js had a fixed ?v=57.9.
- Asset version 57.7.

## Release 57.8 - bottom navigation back, faster conditions with a borrower email, side-by-side property sites, letter formatting (hotfix)

- **Navigation:** the bottom-right bar is back on every page (Home, All pages, Doc Organizer, Income, Full Suite). The "All pages" button and slide-out row in the top bar (57.7) are removed. The Documents page keeps its 57.7 header.
- **Commitment conditions:**
  - **Faster ticking:** ticking a condition kept, received or internal updates the count, the category boxes and the list in place, without redrawing every row.
  - **Category boxes:** check or uncheck all 203(k), HomeStyle, Income, Assets, Credit or Property conditions at once. Each box shows how many conditions it covers and a partial state when only some are kept.
  - **Borrower email pop-up:** a "Borrower email (pop-up)" button, which also opens on its own after an approval is dropped or a conditions list or spreadsheet is pasted. It has To / Cc / Subject, an "Include received items" choice and editable text. Its buttons are "Copy email text", "Copy with check boxes (Outlook / Gmail)" and "Open in email program".
  - **Kept out of the borrower email:** conditions such as "File must be underwritten by…" now count as internal.
- **Approval OCR:** the loan officer's name and NMLS ID, the company NMLS #, and the underwriter's name (also when it is on the line after "Underwriter Name:") are read and filled in.
- **Property details, side by side:**
  - Zillow, Redfin, Realtor.com, Google and the FEMA map open in a window docked to the right half of the screen, and the details panel moves left so data can be typed in beside the listing. Those sites refuse to be shown inside another page.
  - "Map (here)" shows a satellite map inside the panel.
  - Flood, census and building lookups give up after 12 seconds instead of hanging.
- **Dates in words, in every date box:**
  - Counting back from today: "5 years ago today", "5 years" (= 5 years ago).
  - A day in a counted year: "5 years ago on January 1st", "January 1st, 5 years ago", "five years ago on the 1st of January".
  - A day this, next or last year: "March 3 of last year", "the 4th of July next year", "in 2 years from now on July 4".
  - Weekdays: "next Friday", "last Monday".
- **Letters of explanation and CPA letters, formatting:**
  - **Bold and italics:** each is As designed, None, or All.
  - **Fonts a CPA would use:** Times New Roman, Garamond, Book Antiqua / Palatino, Cambria, Georgia, Calibri, Arial, Verdana and Courier.
  - **Two more letter cases:** Sentence case (proper grammar: sentences start with a capital, and names, places, months, "I" and abbreviations such as NY, LLC and CPA keep their capitals) and Small Caps.
  - **Remove all underlines.**
- **Hang protection:**
  - **OCR:** a page that stalls the engine is given up after 75 seconds; the engine restarts and the next page goes on.
  - **Documents:** a document that fails to draw shows a message instead of leaving Print / PDF waiting, and the preview stops waiting after 8 seconds.
- Asset version 57.8.

## Release 57.9 - property site links fixed

- **Redfin:** the link opened Redfin's home page. It now goes straight to the property's Redfin page, through a DuckDuckGo first-result jump.
- **FEMA map:** the old Flood Map Service Center link ignored the address. The button now opens FEMA's current National Flood Hazard Layer viewer and copies the address, so it can be pasted into "Find address or place". The flood zone is still shown in the panel itself.
- **Checked on the live site:** Zillow and Google go to the property. Every site opens in the same window on the right half of the screen, and the details panel moves left. Realtor.com could not be checked from the test browser.
- Asset version 57.9.

## Release 57.10 - a Property page with public records side by side; signatures on every document

- **Property page (property.html):** an address on the left and the property itself on the right.
  - **Left side:** the flood zone, census area and official property record. Detail boxes (year built, living area, lot, style, plus beds and baths where the record has them) fill in from the record and turn green; what you type is kept for that address.
  - **Right side:** Street View, satellite, street map and FEMA's flood map, all shown inside the page. For the flood map the address is copied so it can be pasted into FEMA's search.
  - **Listing sites:** Zillow, Redfin, Realtor.com and Google open in a window docked to the right half of the screen, since those sites refuse to be shown inside another page.
  - **Links and the bottom bar:** link to any address with `property.html?a=` and the address. A new **Property** button in the bottom-right bar on every page opens the loan file's property, or the last address picked.
  - **Elsewhere:** every Property details panel has a "Side-by-side view" button and shows the same public record.
- **Public property records connected:**
  - **New York City:** NYC Planning's PLUTO file. The tax lot is found from the map point, so buildings filed under another address (the Empire State Building is "338 5 Avenue") are still found. Shows building class, year built and altered, building and lot area, floors, units, basement, zoning, assessed value, owner, BBL and a ZoLa link.
  - **Every other New York county:** the state assessment rolls (data.ny.gov). Parcels are ranked by exact street and suffix, the Census town the point lies in, a school district named like the city, and the owner's mailing ZIP. When several parcels match equally (Nassau has about 40 at "1 West St"), a parcel chooser lists them by town and school district.
  - **New Jersey (statewide MOD-IV tax list):** class, building description, year built, assessed value, last year's taxes, last sale, owner.
  - **Florida (statewide tax roll):** use, year built, living area, land, just value, homestead, last two sales, owner.
  - **California:** Los Angeles County (including beds, baths, living area and year built for homes), San Diego County (beds, baths, living area, pool, garage) and San Bernardino County (values, use, zoning). Other counties and states open the county assessor's search.
  - **Off-street map matches:** when the map lands on a different street than the one typed ("1 West St" found as "1 West Jericho Turnpike"), the page says so and the record search uses the typed street.
  - **Owner mailing address:** shown and flagged when it is not the property.
- **Signatures:**
  - **Signature maker.** Every signature and set of initials is kept in this browser and can be renamed, deleted, downloaded as PNG or SVG, or copied in another ink.
    - **Type:** 20 handwriting styles, including five pen-like (monoline) hands close to the calligrapher.ai look. Ink, slant, stroke width, size, variation (legibility), a flourish (underline swoosh, return tail, double underline), "New variation", and initials.
    - **Draw:** with a mouse, finger or pen; the line thins with speed, or follows pen pressure.
    - **From a file:** PNG, SVG, JPG or a photo. Paper removal is optional and is turned off on its own for a transparent PNG or SVG; the ink can be kept or changed.
    - **Saved:** signatures and initials listed apart.
  - **Every document builder:** a Signatures section lists the document's signature lines by name (Purchaser, Seller, Landlord's Signature, Contractor, Donor, Borrower…). Each line can take a signature or initials, with:
    - a look: signature only, or an **e-signature frame** (bracket, "Signed by:", a signature ID and the date);
    - a size, an opacity and a date.
  - **Moving signatures:** a placed signature can be **dragged** on the page, and "Put back on the line" resets it. Print and Download PDF use what is shown.
  - **Frame wording:** the frame says "Signed by", not any e-signature service's name. A signature picture is not a verified e-signature, and the maker says so.
- **Logos:** an SVG logo without a set size keeps its proportions.
- **The calligrapher-ai zip:** it holds only the desktop wrapper (Rust and Sciter); the handwriting network is a separate native library that is not included, so it cannot run on a web page. The typed styles and their variation, stroke-width and legibility controls follow its approach.
- Asset version 57.10.

## Release 57.11 - our own handwriting pen engine

- **Handwriting pen:** written for this site with no outside model. It is the first tab of the signature maker, and has its own page, **handwriting.html**, listed under All pages.
  - **How it writes:** text is set in any of the 20 handwriting styles, each letter is thinned to its centre line and traced into single pen strokes in writing order, and the strokes are inked again.
  - **What it writes:** names, initials or short notes of several lines; periods, commas and the dots on i and j are kept as pen dabs.
  - **Controls:**
    - **Speed:** the writing plays back as it is written; 10 shows it at once.
    - **Legibility:** letters stretch and squash like quick handwriting.
    - **Stroke width**, **opacity** and **slant**.
    - **Sloppiness:** the hand wanders and the line drifts.
    - **Faded:** the pen runs dry along the writing.
    - **Uneven ink:** wavering pressure, skips and paper grain.
    - **Style and ink:** black, blue or navy.
  - **Buttons:** "New take" writes the same words again, a little differently, and Replay plays the writing again.
  - **Output:** PNG, or **SVG made of the actual pen strokes**. Save as a signature or initials to use on any document's signature lines.
- **Type tab:** the same ink controls (opacity, faded, uneven ink) on all 20 typed styles.
- **The calligrapher-ai DLL:** not decompiled or used. It holds Sean Vasquez's handwriting model, which is published without a licence.
- Asset version 57.11.

## Release 57.12 - PNG and SVG files to signatures with no background

- **From a file, rebuilt:** any PNG, SVG, JPG or photo becomes a signature with a transparent background, cropped close.
  - **Background found automatically:** the colour is read from the picture's edges - white paper, cream or grey scans, a coloured fill, an SVG's background rectangle - and removed with soft edges. A picture that is already transparent is kept as it is.
  - **Background choices:** remove the background (automatic), keep only the dark ink, or keep the picture as it is.
  - **Controls:** a removal-strength slider; "Clean up specks" removes dust and scanner noise while keeping the dots of i and j; an ink choice (as in the file, black, blue or navy). Light ink on a dark background is pointed out, so an ink colour can be chosen.
  - **Loading a file:** choose one, drop it on the preview, or paste an image or SVG code (Ctrl+V). An SVG without a set size keeps its proportions.
  - **Preview:** on a checkerboard so the transparency shows, with the background colour found and the signature's size.
- **Document Builder:** every Signatures section has an "Add a PNG / SVG signature…" button that opens straight into this.
- **Tested** with a cream scan with specks, an SVG with a white background rectangle, an already-transparent PNG, and white ink on black: each came out with a transparent background and the ink kept.
- Asset version 57.12.

## Release 57.13 - built PDFs go straight to Ghost Calligrapher to sign

- **Every PDF a page downloads** (letters, worksheets, reports, anything made with Download PDF) is also kept in this browser's recent files for **Ghost Calligrapher** (jcodomo.github.io/calligrapher2), which lists it under Recent files. One shared script, assets/ghost-bridge.js, on every page; the download itself is unchanged.
- After a download a small card offers **Sign it** (opens the PDF in Ghost Calligrapher's Sign tool) or **Edit**. Nothing leaves the device: both sites share this browser's storage, and Ghost Calligrapher keeps the 10 newest files.

## Release 55.14b - self-employment, rental and more of the income worksheet; one look across the pages

- **Self-employment follows the income worksheet** (sections A-E and Tables!J20:K31), proven against the workbook (16 of 16 cases). Fixed: K-1 amounts were multiplied by the ownership percentage a second time (a 10% partner's $10,748 K-1 counted as $1,075); with only one year of returns entered the income was halved; the 1120 net operating loss is added back and dividends are subtracted, as on the worksheet and Form 1084. Added: Schedule F (farm), Schedule D (recurring capital gains - the worksheet takes the larger year), Schedule C line 6 non-recurring income, 1065 line 4 income from other partnerships, business mileage decided on its own with the worksheet's rate table.
- **Rental follows the income worksheet** (7 of 7 cases): the two-year rental screen takes the purchase date and the years of returns the AUS requires; a property bought during a tax year is annualized over the months owned. The fair-rental-days method is kept for part-year rentals without a purchase date.
- **More from the worksheet:** a Union worker option for combined jobs (lowest of YTD, YTD + 12, YTD + 24 on a 360-day basis), the Freddie Mac 1099 method on 1099 income, and a non-taxable portion % so only that share is grossed up (7 of 7 union and 1099 cases match).
- **One look across the pages:** a shared theme (assets/mtgcalc-theme.css) taken from the Income Calculator - navy bar, light canvas, white cards, the worksheet's yellow input cells. Doc Organizer now uses it instead of its own dark design; the hub and Quick match. Loan Suite pages: the KPI chip row that repeated the cards is gone and the page navigation is one row, so content starts higher; the Renovation page has worksheet-style sections and inputs. Only the default Look is restyled; every other Look keeps its own colours. No features were removed.
- **FHA owner-occupied rentals (2-4 units)** follow the worksheet's 'Rent - FHA Owner Occ.' sheet (5 of 5 cases): line 21 net income plus insurance, mortgage interest, taxes, depreciation and the HOA portion of line 19, annualized for a year the property was bought in.
- **FHA non-owner and VA rentals** follow the worksheet's 'Rent - FHA NOO & VA' sheet (6 of 6 cases): a rental method using Schedule E line 21 plus depreciation, annualized for an FHA property bought during a tax year (VA is not).
- **OCR on tax-return screenshots:** Schedule C line 30 (business use of home) is read from the amount column, not the square footage in its instructions.
- **The Income tab inside Full Suite** is the classic calculator; it now points to the up-to-date Income Calculator, which shares the loan file.
- **Worksheet issues to fix in Excel:** February is always 29 days (copied, to match); the rental end-of-year table is frozen at 2013-2017, which breaks part-year rentals bought after 2017 (the calculator uses the real year end); the mileage rates are keyed to today's year and are out of date (copied, to match); Schedule D takes the higher year, unlike every other section; on 'Rent - FHA Owner Occ.' the last input row is still labelled "Sub-total of Expenses" though it holds Schedule E line 21 (net income) - worth relabelling.

## Release 55.13b - this round

- **Self-employment W-2 line:** 1120 C-corporation worksheets now have "W-2 Wages Received From This Business (added in full)", counted in full rather than by ownership, like the 1065 and 1120-S worksheets already had. If the same employer is also on the W-2 tab, the card warns you to count the wages in one place only. Applied to the Income Calculator and to the calculator inside the Loan Suite (both builds).
- **Tax-return screenshots (OCR):** amounts on tax forms are read only when they look like money (commas, cents or the trailing period tax software prints). Box and line numbers, form and section references ("line 29", "section 179", "Form 8829"), years and percentages are ignored. Two-column rows take the amount right after the label, and K-1 boxes whose amount sits on the next row are read correctly.
- **Form detection:** forms are recognized by their own title first (K-1, Schedule E, Schedule C, 1065, 1120-S, 1120), so a Schedule C or Schedule E page that mentions another form in its instructions is no longer filed as a K-1. Schedule E page 2 now shows line 32 total partnership and S-corp income as a cross-check.
- **No empty worksheets:** a document with only cross-check figures (a 1040, Schedule E page 2) no longer creates an empty rental or business record.
- **2023+ Form 1040 wage line** ("Total amount from Form(s) W-2, box 1") is recognized.
- **Restored pages:** all-in-one.html, loan-suite.html, quick-income.html, renovation-suite.html (legacy) and the original landing page (landing.html) are back, so every page of the 55.12 repo is present.
- **40-character names:** scenario names are limited to 40 characters everywhere. Doc Organizer renamed files are limited to 40 before the extension, shortening the employer or bank first and keeping the borrower, document type and dates.

## Release 55.13 - one page per feature, OCR fixes

### Split into pages
- Every Loan Suite tab is its own page (`loan-suite-*.html`, 19 pages). The Income Calculator, Quick, Doc Organizer and Full Suite are separate pages too, with a hub `index.html`.
- The engine lives once in `assets/` (scripts byte-for-byte; stylesheets recreated as real `<style>` elements so reports and print views keep their styles). Each page is about 37 KB.
- Pages share one saved loan file. Links that lead to another feature open that feature's page. `?nav=0` hides the page navigation; `?chrome=bare` shows only the page content.
- `income-calculator-standalone.html`: the Income Calculator as one self-contained file.

### Fixed
- **Text-layer PDFs were read as one line.** The built-in PDF reader runs first and joined every string on a page, so labels and amounts from different rows ran together (Net Pay YTD was read as Regular YTD, the ZIP code as hours). It now follows the PDF text-positioning operators and rebuilds rows by position (Income Calculator and `loan-ux.js`).
- **The offline PDF stand-in collapsed rows again.** It gave every row the same position, so readers that group by position merged them. Each row now has its own baseline (`loan-ux.js`; fixes Documents & OCR).
- **Rate and hours swapped** on stubs that print "Hours Rate"; the column header now decides the order (Income Calculator and the suite's document parser).
- **Qualifying income of $0** when a stub gave no weekly hours: Auto chose "current pay" (rate x hours = 0). Current pay is now used only when there is a current-pay figure; otherwise the YTD average governs (both calculators).
- **Doc Organizer:** PDF text kept its rows (the borrower name is now found on PDFs), and the income handoff uses the year-to-date amount on each earnings row instead of hours or the current period.
- **Draft LE** showed only the Scenarios list; the page now shows the three-page draft Loan Estimate inline, live, with Print / Save PDF.
- **Credit** opens its Credit workspace; **Scenarios** opens with its card expanded.

### Verified (Chromium)
All 25 pages load with no errors or missing files. Original Full Suite and the split pages give identical outputs across four scenarios; independent math 10/10. OCR on a text PDF, a photo and a scanned PDF gives the same correct figures in the Income Calculator, the single-file Income Calculator and Documents & OCR, and applies to the W-2 worksheet. Page links, the shared loan file, Live Summary links, Back to Qualify, the income handoff and both URL options checked.

## 2026-10-09 - Release 55.12 optimization, calculation and cleanup pass

- Final deployment audit: corrected an explicit zero-hours entry being changed to 40 hours, accepted ISO pay-period dates, and stopped redundant header DOM moves from blurring the scenario name input. Verified focus and scroll position remain stable while the background scheduler runs.
- Rechecked the release against independent mortgage payment, FHA MIP term/LTV/loan-band, 11-year MIP duration, amortization, income, Schedule E report, and real text-PDF extraction tests. FHA table reference: https://www.hud.gov/sites/dfiles/OCHCO/documents/2023-05hsgml.pdf.

- FHA annual MIP now follows the HUD table by term, base-loan band and LTV (30-year: 0.50%/0.55%, high balance 0.70%/0.75%; 15-year: 0.15%/0.40%/0.65%) until a rate is picked by hand; picking the table rate again returns the file to automatic. Previously every file stayed at 0.55%. The rate menu gains 0.40% and 0.65%.
- Quick calculator FHA MIP uses the 15-year rates and stops after 11 years (132 payments) at 90% LTV or below.
- Scenario Compare: MIP % and seller concession % are divided by 100 (a typed 0.550 had become a 5% MIP).
- Quick Income Worksheet rewritten: typing no longer loses focus after one character, employer names persist, the history table is real table markup, variable income is averaged over the months each column covers, and a declining trend uses the most recent year. The worksheet collapses until it holds figures.
- Income Calculator: removed the old second bottom bar and the duplicate sync-bridge load; html2canvas/jsPDF deferred and PDF.js lazy-loaded.
- Sync bridge: correct page detection, income re-imported only when it changes, own-page records ignored.
- Full Suite: enhancement sweeps stay on the idle-aware scheduler for the whole page (idle script time 79 ms → 1 ms per 10 s after settling); removed the duplicated metric row, the empty Full-view band, the repeated Renovation/Max mortgage switch and a repeated Live Summary hint; LTV report label states its basis.
- Doc Organizer: one subtitle, no duplicate page buttons, handoff card after Add/Name, CDN libraries deferred, stray Grammarly markup removed.
- Landing cards in one row; bottom navigation smaller and hides while scrolling down. Quick links point to Full Suite.
- Verified: 33 calculation checks against independent formulas, button/menu/select sweep on all 9 pages with no script errors, node test-static.mjs passing.

## 2026-10-09 - Release 55.11 income reconciliation and consistent navigation

- Added one shared five-item bottom navigation with fixed icons: Home, Quick, Doc Organizer, Income Calculator, Full Suite. The overlapping All-in-One launch is consolidated into Full Suite; existing URLs remain available.
- Compacted loan scenario and control cards outside the Full view, and restored a responsive multi-column setup input grid.
- Reconciled Schedule E with the NMB rental formula: rent plus add-backs minus total expenses, divided by months rented; use a single entered year automatically, average two years, or use the recent year when declining. Personal-use days are recorded separately from fair rental days.
- Replaced Schedule E report detail with the requested ordered two-year worksheet, fair rental days and one net rental amount. Optional PITIA remains editable and affects the final qualifying total without adding PITIA or gross-rent rows to the report.
- Corrected W-2 unreimbursed expense deductions and incomplete variable-income history in Auto mode.
- Fixed organizer rental extraction being omitted, nested OCR records being discarded as empty, and interest/depreciation aliases. Expanded Loan Suite assignments to all Schedule E categories for both years.
- Verified representative income scenarios, report output, freeform live edits, entry-point navigation, and real text-PDF extraction with CDNs offline. The supplied workbook contains broken references in several wage/FHA sections; those formulas were not copied into the app.


## 2026-10-07 - Release 55.10 Quick worksheet + Doc Organizer bridge

- Added the older-style Quick Income Worksheet above the live mortgage calculator. It supports multiple employment records, variable-income history, other monthly income, borrower/file metadata, print, local autosave, and a reviewed “Use for mortgage calculator” handoff.
- Added a dedicated Doc Organizer page and landing-page navigation entry. The organizer keeps local PDF/image OCR, renaming, splitting, combining, and ZIP download, while adding direct links to Quick, Income Documents, Loan Documents, All-in-One, and Full Suite.
- Added a shared OCR handoff from reviewed organizer results into the Income Calculator and Loan Suite workflow. Parsed borrower, employer, wage, rental, and asset fields remain reviewable; values are never silently applied.
- Added the existing offline-first PDF reader bridge to the organizer so text PDFs can be read without waiting for a first-load CDN connection; scanned PDFs continue to use the optional PDF.js/Tesseract path.
- Preserved the mortgage calculator, all existing pages, calculations, document generators, and compatibility aliases.

## 2026-10-07 - Release 55.9 offline-first OCR pass

- PDF file inputs now install the local reader during capture, before inline handlers run, so text PDFs no longer fail when the first-load CDN reader is unavailable.
- Text-layer extraction is attempted locally first with ASCII85 and Flate/Raw-Flate stream support; PDF.js remains an optional background fallback for scanned/image-only PDFs.
- Expanded Loan Suite OCR assignment coverage for W-2/paystub, Schedule C, Schedule E, Social Security/SSDI, pension, VA, support/alimony, interest/dividends, royalties, 1099/contract income, and asset statement balances.
- Preserved review-before-apply behavior, universal prompt/JSON workflow, shared handoff to the Income Calculator, and all existing calculations and document generators.

## 2026-10-07 - Release 55.8 PDF/OCR resilience pass

- Added lazy PDF.js loading with CDN fallbacks so PDF imports do not fail immediately when the preferred reader is unavailable.
- Added a conservative browser-native PDF text-layer fallback for ordinary text PDFs; scanned/image-only PDFs still surface a clear OCR guidance message.
- Added ASCII85 + Flate stream support for common generated PDFs, cache-busted the Loan Suite bridge, and mounted OCR assignment controls on the visible shared document cards (not only the hidden legacy review panel).
- Preserved the shared OCR workspace, explicit assignment fields, review/apply flow, and all existing calculations and controls.

## 2026-10-07 - Release 55.7 OCR-to-income handoff

- Added explicit Loan Suite OCR assignment controls for borrower, W-2/paystub, Schedule C, and Schedule E destinations.
- Added reviewable handoff actions that send assigned OCR values to the Income Calculator Documents tab without silently applying values.
- Added shared handoff metadata, source text, assignment context, and copyable income JSON for audit/review.
- Preserved the existing Loan Suite OCR parser, AI JSON path, document assignment controls, and all calculation behavior.

## 2026-10-07 - Release 55.5 OCR and Schedule E quality pass

- Schedule E now presents the prior/current tax-year rental worksheet in the same line-item layout as the supplied NMB reference, including fair-rental days, personal-use days, PITIA, gross cash flow, and the two-year average used for planning.
- Restored the compact Quick W-2 bridge while retaining the complete W-2 worksheet and live mortgage handoff.
- Improved income-document PDF reading by ordering text items by visual row/column before field extraction; added a secondary Tesseract CDN fallback for scanned PDFs and images.
- Added OCR label normalization for common scan errors across W-2, paystub, Schedule C, and Schedule E labels without changing extracted amounts.
- Retained JSON extraction aliases and manual review/apply controls so OCR results remain editable and verifiable.

## 2026-10-07 - Release 55.4 income workflow pass

- Added a compact Quick W-2 bridge to the Income Calculator. It supports hourly, weekly, bi-weekly, semi-monthly, monthly, and annual pay, YTD/prior-year averaging, variable pay, and a push-to-worksheet action without removing the full W-2 worksheet.
- Reworked Schedule E into a rental worksheet with prior/current tax-year columns, fair-rental-day and personal-use-day proration, PITIA inputs, gross rental cash flow, net cash flow after PITIA, and a transparent two-year average basis.
- Preserved legacy rental records during migration and kept lease-method records on the existing calculation path.
- Expanded document JSON compatibility for Schedule E aliases (`scheduleE`, `rentals`, `priorYear`, `currentYear`, `y1`, `y2`) and retained the existing local PDF/OCR pipeline and review/apply workflow.
- Added static coverage for the additive enhancement script; all existing page links, aliases, and calculations remain in place.

## 2026-10-02 - Release 55.3 fix-up pass

- Header behaves as before: All-in-One, Full Suite and Loan Suite open at the top with the full Loan Suite header on screen. Startup no longer jumps 1,300 px down to the Quote card or focuses a field; explicit ?tab= links still jump to their section.
- Removed the 55.2 header overrides (forced heights, paint containment, forced bar colours, app width cap); kept the stable scrollbar, no sideways drift, compact card rhythm and reduced-motion rules.
- Layout: Scenario Control metrics in two aligned rows of four; the draw-fee notice shows only on Renovation and Closing; the calculator's amortization table starts collapsed behind Show schedule (page about 380 px shorter).
- Mortgage calculator: Loan amount is editable everywhere. In All-in-One and Full Suite it re-solves the file and the field shows the solved figure; on Quick it solves the down payment.
- Quick matches the app theme: Light, Dark and every Look palette carry over, including the calculator.
- Automatic file name follows the figures ($Loan - LTV% - Rate% - Program); a typed name is never changed.
- County stays selected after a ZIP lookup outside New York.
- Verified in Chromium on these files: Release 55 features 73/73, Income Calculator 41/41, Loan Suite math 23/23, navigation 52/52, landing click-through 18/18, every dropdown and input swept with no errors, node test-static.mjs passing.

## 2026-10-02 - Release 55.2 layout pass

- Made the application and suite headers opaque and stable so content does not show through while scrolling.
- Tightened card padding, vertical rhythm, top-bar height, and wide-screen max widths while preserving responsive scaling.
- Kept all inputs, menus, navigation, calculations, and live-summary behavior unchanged.

## 2026-10-02 - Release 55.1 performance pass

- Added a shared rendering pass to all eight entry points to prevent horizontal reflow, reserve scrollbar space, and reduce animation-driven scroll judder.
- Kept calculation and navigation code unchanged; reduced transition duration only when motion is enabled and respected reduced-motion preferences.
- Retained all Release 55 features, direct routes, and compatibility aliases.

## 2026-10-02 · 10.02 / Release 55 reapplied

- Replaced the published primary pages with the supplied Release 55 build.
- Restored the tested Quick, All-in-One, Full Suite, and Loan Suite workflows.
- Preserved legacy direct entry points so existing bookmarks continue to open.
- Re-ran the static page/script/navigation check.
- Re-ran the supplied Release 55 Node tests: 18 passing, 0 failing.
- Kept browser-saved shared values, editable quote popups, locks, ZIP lookup, loan comparison, amortization, renovation, income, OCR, and document workflows from the supplied build.
## Release 55.6 — shared OCR + compact editable loan metrics

- Added a shared browser OCR handoff so reviewed JSON imported from the income calculator can be copied/opened from the loan-suite document workspace and routed back to the Income Calculator Documents tab.
- Loan-suite metric cards are now tighter at desktop and responsive widths while remaining keyboard-accessible, clickable, and routed to their existing detail/edit workspaces.
- Preserved all existing calculation and document-generation behavior; the bridge is additive and stores only the user-reviewed OCR payload locally.

## Release 57.14 - Ghost button, signature pad, faster OCR

- **Ghost button** in the bottom-left corner of every page: open the last PDF you built in Ghost Calligrapher's editor in a new tab, sign it there, or open the signature pad. The card shown after a download now says "Open in editor".
- **Signature pad:** draw (smoothed ink that thins with speed, pen pressure when available) or type your name in a script face, pick the ink colour, then Keep, Save picture, or **Sign last PDF**, which opens the PDF in Ghost Calligrapher with that signature ready to place. Signatures are kept in Ghost Calligrapher's Saved signatures on this browser.
- **Faster OCR:** scans are read by up to three OCR workers side by side (one per spare processor core), in page order, with the same 75-second hang guard and low-confidence second reading.

## Release 57.15 - Income Calculator reference tables load again; engine check on Windows

- **Income Calculator (both versions):** the page no longer stops with "__createBinding is not defined" while loading its reference tables (state transfer taxes, NY mortgage recording and mansion taxes, seller concession limits, states and counties). Since v57 the copied tables also came out empty; they now load, so the Document Builder on that page uses the same figures as the Loan Suite.
- **tools/engine/install.mjs --check** ignores line endings, so a Windows checkout (CRLF) no longer reports the Full Suite engine as out of date when it is the current build.

## Release 57.16 - transfer and mansion taxes brought up to date

- **New York outside NYC:** the mansion tax is 1% from $1M at every price, and the transfer tax is 0.4%. The higher mansion tiers from $2M (the NYC supplemental tax, 1.25% to 3.9%) and the 0.65% transfer rate from $3M now apply only in New York City (Tax Law 1402 / 1402-a). Example: a $2,500,000 Westchester purchase now shows $25,000 mansion tax (was $31,250). The "what this would cost in New York" comparison uses New York outside NYC.
- **New Jersey:** since July 10, 2025 (A5804) the mansion fee is paid by the seller and is graduated on the whole price: 1% $1M-$2M, 2% to $2.5M, 2.5% to $3M, 3% to $3.5M, 3.5% above. It no longer adds to the buyer's closing costs; the seller's share is shown for information.
- **Vermont:** the property transfer tax is paid by the buyer, 1.25% plus the 0.22% clean water surcharge (1.47%); a principal residence pays 0.5% on the first $200,000 (not modelled - enter an override). The "$5M+ mansion tax" row, which Vermont does not have, is removed.
- **Los Angeles (Measure ULA, seller-paid):** 4% from $5.4M and 5.5% from $10.9M (thresholds from July 1, 2026).
- **Rhode Island:** the high-value note now gives the rule (an extra $3.75 per $500 above $824,000 in 2026, seller-paid).
- The Document Builder passes the NYC flag to the mansion tax lookup. Regression cases added for Westchester, NYC, Nassau at $3M and New Jersey.

## Release 57.17 - signature pad pictures on white

- **Signature pad → Save picture** saves just the signature, cropped, without the pad's guide line, on a white background by default; pick **Background: None** for a transparent PNG. The choice is shared with Ghost Calligrapher's picture background setting.

## Release 57.18 - Document Builder PDFs are clean text, not pictures

- **Download PDF writes real text, lines and boxes** (like printing to PDF), read from the laid-out pages: sharp at any zoom, selectable and searchable text, files of 4-50 KB instead of large page pictures, and no compression marks or grey haze. Logos and drawn signatures still go in as pictures; check boxes are drawn as boxes. If anything unexpected fails, the older picture method is used instead.
- **Words keep their spacing:** each word is placed at its exact position and measured as the PDF draws it (no kerning), so pairs like "Tenant will" and "PAYMENT TERMS" no longer run together.
- **Lease signature lines are black** (they were blue).

## Release 57.19 - search that keeps the page in place, OCR on sparse scans, typed months, stress-tested calculations

- **Search no longer disturbs the page.** Jumping to a result scrolls only the page and boxes meant to scroll, never sideways and never boxes that hide their overflow (that shifted and clipped sections). Results that sit in parts of a page that cannot be shown (the Income Calculator's own screens kept hidden inside the Loan Suite pages, the retired pay stub screen) are no longer offered - choosing them did nothing. A field the page has redrawn since the list was made is found again.
- **The bottom of the page is tidy on phones and tablets.** Search is now an item in the page bar instead of a separate floating button that covered it, and Documents and Ghost sit side by side above the bar instead of on top of each other.
- **OCR reads sparse and noisy scans.** Before reading, a picture's contrast is stretched; the ink end was taken from the darkest 1% of pixels, which on a short letter or a noisy scan (under 1% ink) was the paper's grain, so the reader saw speckle and returned nothing. Checked with generated bank statements, gift letters, contracts, a dark-mode screenshot, a blurry scan, a noisy sparse letter and a photo-like page: all read with the right figures. The Doc Organizer uses the same OCR version as the other pages.
- **Typed months:** the loan calculator's First payment and Paid in boxes (Quick, Loan Suite, Full Suite) take Jan 2027, 1/2027, 01/27, 2027-01 or a month name; anything else is outlined and the month kept. The legacy renovation page's number and date boxes are free-form too.
- **Document Builder PDFs:** text shown in capitals by its style (EMPLOYEE, COMMITMENT) is written in capitals, and the spaces between words are real characters, so copied or searched text no longer runs words together.
- **Standalone Income Calculator:** opening a document builder from search loads it from assets/ (it showed "could not be loaded").
- **Pay stub OCR in the Income Calculator** reads the employee name alone when another label shares its line ("Jane Q Sample        Employee ID" gave the whole line).
- **Calculation stress test** (tests/calc-fuzz.mjs, part of npm test): 4,000 random loan files across every program, renovation on and off, odd and extreme figures - no crashes, no NaN, and P&I, the payment total, taxes and insurance, FHA UFMIP and total loan, cash to close and the credit and range rules all match formulas worked out independently.
- Script version numbers are the same on every page (one cached copy each).
- **What's new page** (changelog.html, linked from All pages and found by search): every change day by day, each day split by section of the suite (Loan Suite & calculations, Income Calculator, Documents & OCR, Document Builder, Property & Quick, Signatures & Ghost, Search, layout & pages, Tests & checks, Fixes), with a button per section. Also as CHANGELOG-BY-DAY.md, rebuilt from this file with `npm run changelog`.

## Release 57.20 - Encompass view, custom escrow dates, transfer tax calculator, solved payment reserve, MI removal, aggregate schedule

- **Encompass view** (loan-suite-encompass.html, in the page bar as Encompass and under All pages): the loan file laid out like an LOS 1003 screen - a Forms list on the left, blue section bars, Borrower / Co-Borrower columns and labels beside compact boxes - in the suite's own colours, with the live summary kept on the right. Forms: 1003 URLA (Loan File, Borrower Information, Transaction Details with monthly housing expenses, Subject Property, Employment & Income, Credit & Liabilities, Assets & Gifts, Details of Transaction lines A-N, Declarations A-M with homeownership education and counseling), Closing Costs, Escrow / Impounds with the aggregate schedule, and Qualification. Every box the calculator uses writes to the same loan file as the Simple and Advanced views (Simple and Advanced are one click away), so a file can be started here and finished anywhere, or done entirely here. Income broken down by base, overtime, bonus and commission sets the borrower's gross income; the three credit scores set the decision score (lower middle score); the liabilities table sets monthly debts (paid-off and excluded lines left out); the assets and gifts tables set liquid, retirement and gift funds. Boxes the calculator doesn't use (employment, addresses, declarations, title) are kept with the scenario in this browser only.
- **FHA 203(k) worksheet only for FHA renovation loans; HomeStyle only for Conventional renovation loans.** In the Encompass view the FHA 203(k) Maximum Mortgage Worksheet form (renovation inputs, results and every worksheet line) shows only when the loan is FHA with renovation, and the HomeStyle Renovation form only when it is Conventional with renovation; the renovation type list offers 203(k) Limited / Standard for FHA and HomeStyle for Conventional.
- **Aggregate escrow analysis listed right below Taxes & escrow** on the Closing, Escrow and Taxes & Proration pages: monthly deposit, annual escrowed, cushion, lowest balance and initial deposit, then the twelve-month schedule (payment due date, deposit, what is paid out and when, the running balance starting from the initial deposit, the lowest month highlighted, totals). It follows the closing, first payment and tax due dates as they change; Hide schedule folds it.
- **Custom dates in prorations, escrow and tax impounds.** The dates still sync with the loan file automatically, and each can be overridden: Prorate to (a date other than closing), the first payment date (Auto / Custom), the escrow cushion, and Custom due dates (any MM/DD with a share of the tax) that become the escrow disbursement schedule. The Date-driven escrow card's Closing, First payment and First tax due boxes are editable too.
- **Transfer Tax Calculator** under Taxes & Proration: state, price and NYC, synced with the loan file until edited; seller transfer tax and the buyer's mansion tax where it applies.
- **Payments rolled into the loan get a cushion of 10% or $100, whichever is greater,** and the reserve is solved together with the payment it covers: the larger loan makes a larger payment, which is re-reserved until the two agree (4-5 passes), so the figures no longer chase each other. The reserve's base, cushion and passes are shown.
- **MI removal under 80% (Conventional):** when the total loan after renovation is below 80% of the after-repair value, a green notice on the summary offers removing MI; it opens the MI section, where a "Remove mortgage insurance" box takes it out of the payment. Never ticked by default; a warning shows if it's ticked but the loan doesn't qualify.
- **AI Income (preview, not connected):** the planned Income Calculator module - drop income documents, use your own Claude API key, get an income report PNG and JSON. Structure only: the request builder, report schema, draft prompt, validation and PNG / JSON output from a sample report. No API is called and no key is stored.
- **Tab icon** on every page: the pen-stroke icon in a lighter blue (Ghost Calligrapher uses it in a darker navy).

## Release 57.21 - one menu everywhere, Encompass beside Simple and Advanced, quick edits from the live summary, same-business documents

- **The same page bar, Documents and Ghost buttons on every page.** Property, All pages, Handwriting and AI Income were missing Search and the Documents button (Ghost moved over to fill the gap), so the bar looked different there; every page now has Search, Home, All pages, Doc Organizer, Property, Income, Encompass and Full Suite in the same place.
- **Encompass is now the third view of the Full Suite: Simple | Advanced | Encompass**, in the same switch at the top. It no longer opens the older Loan Suite menu (File, Loan, Costs, Underwriting, Results, Home, Income Calculator, Full Suite, Quote & Setup, Setup) under the header; the header, page bar and live summary are the same as Simple and Advanced. Switching between the three views is instant (no page load), with a short cross-fade; the page bar's Full Suite and Encompass links switch in place too. loan-suite-encompass.html still opens straight on the Encompass view.
- **The Loan Suite pages' own menu** no longer repeats Home, Income Calculator and Full Suite, which are in the page bar.
- **FHA 203(k) and HomeStyle worksheets in the Encompass view match the Renovation page:** besides the costs, they now have the draws (set the number myself, number of draws, inspection and title fee per draw, initial material release, fees follow the draw count), the supplemental origination fee, discount points on rehab, utilities off, and the draw schedule. They use the same loan file as the Renovation page, and an **Open the Renovation page** button goes straight to it. Rebuilding the worksheet after a change keeps the cursor in the box being typed in.
- **The loan file stays live across browser tabs:** a change on one page (for example the Renovation page) shows in every other open Loan Suite tab - Encompass, Simple, Advanced, the live summary - without a reload. A tab waits until you leave the box you are typing in.
- **Live summary figures open a quick editor first:** clicking a figure in the Live Summary, a stat card, or a Simple-screen summary figure opens a small popup with the inputs behind it (for example Renovation: renovation loan, type, budget, contingency, consultant, architect, permits, inspection and title fees, payment reserve, draws), editable in place; everything recalculates as you type and the figure at the top of the popup follows. **Go to section** opens the page that owns the figure, as the click did before; Ctrl-click still goes straight there.
- **Faster page changes:** pages in the page bar are fetched ahead while the browser is idle, a page's scripts when the pointer rests on its link, and a page-bar link opens on press instead of release. Page changes cross-fade with the page bar, Documents and Ghost buttons held in place.
- **Two years of returns for one business are recognised as the same business.** Dropping several income documents into the Income Calculator's Documents tab - two years of Schedule C, K-1s or 1120-S, or W-2s and a pay stub from one employer - puts them on one worksheet, each year in its own column (2025 in the most recent year, 2024 in the prior year), instead of one worksheet per document. The business is recognised by its EIN, or its name with spacing, punctuation and LLC / Inc / Corp set aside ("Bright Path Consulting LLC" and "Bright Path Consulting, L.L.C." match). When a newer year arrives after an older one, the years move along. The document library shows "Same business as N other documents" with the years, and **Read all together** reads them in order.

## Release 57.22 - W-2 years in the document reader

- **A W-2 for a finished year is no longer read as year-to-date pay.** When the reader put a 2025 W-2 in a job's first column ("Most recent / YTD"), the worksheet divided it by the months elapsed this year (88,000 over 10.7 months = $8,250 a month instead of $7,333.33). A W-2 in the first column now dates that column's YTD at December 31 of its year; when a newer pay stub arrives, the W-2 years move to Prior year and Two years prior and the stub's year-to-date figures take the first column.

## Release 57.24 - smooth page changes, guideline search, pages that no longer freeze

- **Smooth transitions on every page:** page changes cross-fade on all 38 pages (the dock, Documents and Ghost buttons stay put), Income Calculator tabs fade in, and the document builder and Documents library ease open (assets/mt-motion.css, loaded in each page's head so it works before the first paint; off with the system's Reduce motion).
- **Guideline search** (guidelines.html, Guidelines in the dock): Fannie Mae, Freddie Mac, FHA and VA guideline search from Guideline Lookup, run on this computer. Every Ctrl+K search also offers "Search the guidelines for ..." The optional AI key is kept only while the tab is open unless you tick Remember. Rebuild with `node tools/guidelines-sync.mjs <guideline-lookup folder>`.
- **Faster pages:** the address helper read the label of every input on the page after each change (up to 1.2 s frozen on the Loan Suite's Advanced page); it now skips number boxes, checks each input once and works in idle moments. The Loan Suite's background tasks run in short slices. Loan Suite pages had 0.25-1.6 s of freezes while opening; now none longer than 50 ms.

## Release 57.25 - calculation and document-reading fixes found by the deep test matrix (started as 57.23)

- **FHA MIP band:** a loan sized at exactly 95% stays in the 95%-or-less band (the loan-to-cost ratio is rounded to 6 places, so rounding the loan to cents cannot push it into the next band).
- **Conventional PMI** is priced at the loan's real LTV (base loan against the lesser of cost and appraised value), so a low appraisal is no longer priced at the down payment percent.
- **Seller concession bands:** 75.005% LTV falls in the 75.01-90% band (6%), not in the gap between bands (3%).
- **W-2 reading:** each box is read from its own label (box 1 and box 2 often share a line); a W-2 for a finished year is not read as year-to-date pay; "Cat. No." and form numbers are not read as amounts.
- **Same business:** "Elm Street Bakery" is recognised as a business name, while "Number, street, and room or suite no." is treated as form instructions.
- **New tests:** tests/deep-matrix.mjs (every state, program, renovation, unit count and occupancy; 149,208 checks) and tests/bizid-matrix.mjs (8,994 checks), both passing.

## Release 57.26 - next-level guideline search, PITIA that adds up

- **Guideline search operators:** `"exact words"`, `-word` to leave a word out, `in:fha` / `in:fannie` / `in:freddie` / `in:va` to search one guide; section codes jump straight to the section.
- **Browse topics** with one click (income, self-employed, gifts, large deposits, bankruptcy and foreclosure, DTI and reserves, condos, renovation, manufactured homes, co-borrowers, VA entitlement, student loans).
- **Compare agencies:** the best match from Fannie Mae, Freddie Mac, FHA and VA side by side, each with its answer lines.
- **In the reader:** find in this section, Save (Saved list), Copy link (opens the same section), Related sections; Recently read on the start screen; voice search; keyboard (`/`, arrow keys, Enter, Esc).
- **Income Calculator, PITIA:** the total is now the sum of the rounded lines shown above it (as on a Loan Estimate). Before, $2,022.62 + $666.67 + $150.00 could show as $2,839.28.

## Release 57.27 - smarter guideline search, a page finder that forgives typos

Ideas from [qdrant/page-search](https://github.com/qdrant/page-search) and [Aperio](https://github.com/aperio-search/aperio), rebuilt to run in the page (no server, nothing downloaded or sent).
- **Guideline search finds more, and better first:** 527 test searches now find 99.4% (was 97.0%), mean reciprocal rank 0.981 (was 0.942), every section searched by its title (200/200), and typing mistakes in titles 42/42 (was 36/42). About 2.5 ms per search.
- **Meaning search** for questions: passages of the guides are matched by meaning as well as words (learned from the guides themselves, 8,337 passages, loaded in the background); a result found by meaning shows the passage that matched.
- **Typing mistakes** (swapped letters, a rare word one letter from a common one) are corrected and the corrected words are used for the whole ranking; **word forms** (verify / verified / verification), **accents**, **phrases with small words** ("gift of equity") and **titles without their small words** all match.
- **Everyday questions:** "can my parents help with the down payment", "grandma wants to pay closing costs", "income that is going to end soon", "seller is paying my closing costs" go to the right sections.
- **Ctrl+K page finder:** 189 test searches find the right page or document builder in the top 3 every time (was 70.4%): typing mistakes ("escrw cushion", "renovaton budget", "guidlines"), shorthand (dti, le, cd, mip, fico, rehab, p&l, 1003) and plain English ("where do I enter the transfer tax"). tests/page-finder.mjs is part of npm test.

## Release 57.28 - guideline search understands everyday questions (MiniLM)

- **Meaning search with a real language model:** questions on the Guidelines page are now also read by MiniLM (all-MiniLM-L6-v2, the small sentence model qdrant's page search uses). Every guideline passage (11,953) and section title was read once ahead of time; the model reads your question in about 10 ms. It runs in the browser: the model (23 MB) is downloaded once from Hugging Face and kept, and searches are not sent anywhere. Turn it off in Settings; offline, or turned off, the meaning search built from the guides is used as before.
- **70 everyday questions that avoid the guide's own words** ("my ex pays me every month for the kids", "I rent my place out on Airbnb", "I'm on maternity leave right now", "the house sits on a steel chassis"): the right section is in the top 5 for 47 (was 31), and first or second far more often (mean reciprocal rank 0.550, was 0.274). The 527 earlier test searches are unchanged at 99.4%.
- **Real words are no longer "corrected":** a word the guides never use but that is ordinary English stays as typed (kids no longer becomes bids, visa no longer via, fired no longer filed); misspellings are still corrected.
- The What's new page now lists releases 57.24 to 57.28.

## Release 57.29 - the most asked guideline questions come up right first

- **73 most asked questions** on the Guidelines page, each pinned to the sections that answer it: all 27 of Fannie Mae's top trending Selling Guide FAQs (updated 2026-11-18), HUD's FHA trending FAQs, and what borrowers and loan officers ask most (down payment, minimum credit score, maximum DTI, removing mortgage insurance, FHA MIP, waiting periods after bankruptcy or foreclosure, reserves, seller contributions, gift funds, student loans, rental and self-employed income, and more).
- Asked in full, by a short form ("gift funds", "fha mip", "mdcs"), misspelled, or with Fannie or FHA named, the right section opens first: 630 of 630 test searches. The 527 earlier test searches stay at 99.4%.
- The start screen lists the 12 most asked (all 73 one click away), the search box suggests them as you type, and results say when a most asked question was recognised.
- Fix: word forms (verified / verify, funded / fund) now match for every word; words containing the letter d were skipped.

## Release 57.30 - documents read right, even from a poor scan, and their figures land in the right places

Tested with 30,000 generated documents of 19 kinds (pay stubs, W-2s, The Work Number, Schedule C, Schedule E, K-1s, bank, 401(k) and IRA statements, gift letters, contracts, Loan Estimates, mortgage statements, appraisals, tax bills, insurance, HOA, leases, contractor bids, credit reports), clean and with the damage OCR does, and with real OCR on documents drawn as printed, scanned and photographed pages.
- **Reading:** the right document type for 30,000 of 30,000 (was 94.4%); figures 99.99% right on clean and lightly damaged copies and 99.6% on heavily damaged ones (were 97.9% / 96.8% / 77.2%). A figure the reader cannot be sure of is left blank or shown unticked with a note to check it, never put in quietly: 0 wrong figures in the Income Calculator's reader.
- **OCR clean-up before reading** (every reader): letters read for digits inside amounts (O for 0, l for 1, S for 5, B for 8), "1, 234.56", "1,234,56", "192.251.37", "192,25 1.37", "$4,649:90", "23 418." and runs of spaces; words, dates, rates and percentages are left alone. Dates OCR could not have meant (2626) are not used.
- **The Work Number:** "Average Hours Worked/Pay Period" is read (40 hours a week from 80 a bi-weekly period), a doubled space no longer hides "Rate of Pay", and income rows without a $ are read, so the current year is no longer taken from last year's row.
- **401(k) and IRA statements** were read as bank statements, so their balance went to liquid assets; they are retirement accounts now.
- **W-2s and tax forms:** box amounts below a stray OCR line are found; on a form in capitals the next line's amount is no longer taken; a form line number OCR joined to its amount ("16 Taxes ... 167,762.") is shown unticked to check. The Loan Suite's own document reader has the same fixes.
- **Schedule E into the Income Calculator:** an uploaded return went into a column labelled 2025 beside an empty 2026 column that counted as the most recent year, so the rental income came out at $0. The columns are now the last two filed tax years, a return goes into the column for its own tax year, and the other year of the same property goes on the same worksheet (two years averaged, or the most recent when income fell). Files saved with an empty 2026 column move back a year.
- **Appraised value into the Loan Suite:** a value from an appraisal (or any import) was replaced by the purchase price within a second; it now stays, as a typed value does.
- **The lender's origination and processing fees** read from its Loan Estimate or fee sheet are kept when the New York closing estimate refreshes.
- **Handoff tested in the pages:** 108 income documents put on worksheets with every figure and the monthly income checked by hand (628 of 628); Document Center: 54 of 54 values into the Income Calculator, 358 of 358 into the Loan Suite, and everything waiting in the queue placed when the Loan Suite opened.
- **Real OCR** (the suite's Tesseract reader) on drawn pages, 288 figures: printed 95 of 96, scanned 90 of 96, phone photos (tilted, blurred, JPEG) 69 of 96; wrong figures 27 before these fixes, 15 after - most of the rest are digits OCR misread in photos, which no reader can know.
- Tests: tests/ocr-slam.mjs (in npm test), tests/ocr-handoff.mjs and tests/ocr-real.mjs (run in the page; see their headers).

## Release 57.31 - agency rules brought up to date (Fannie Mae's new rental chapter, Freddie Mac), Schedule E alerts, side-by-side rules, the best OCR everywhere
Checked against the guides on 2026-11-22: the Fannie Mae Selling Guide (rental income restructured 09/02/2026, SEL-2026-08; income chapters renumbered in 2026), the Freddie Mac Guide (5306.1 effective 11/04/2026) and HUD Handbook 4000.1 (revised 08/12/2026).
- **Schedule E alerts:** when net rental income falls **more than 20%** from the prior year to the most recent one, the property shows a red alert (only the most recent year can be used, with a written explanation that the lower income is stable), and the findings list it. When it **rises 10% or more** on a conventional loan, a green **Recommended: one year of returns** box shows the most recent year against the two-year average (Fannie and Freddie qualify rental income from the most recent year's Schedule E), with a button that sets the AUS requirement to one year.
- **Lease method by kind of property**, with Fannie Mae, Freddie Mac and FHA side by side and 12+ months of property-management experience: **departing residence** (Fannie, new 09/02/2026: market rent from Form 1007 or three comparables, no leases, positive rent only offsets the payment, six months' extra reserves without experience; Freddie: an executed lease, full rent with a year of experience; FHA: only when relocating 100+ miles with 25% equity), **ADU** (75% of the rent added to income, capped at 30% of total qualifying income), **subject property** (purchase / Form 1007, 2-4 units the borrower lives in), **investment bought within 45 days** (Fannie: market rent, offset only) and **short-term rental** (Fannie: 50%). The property's payment is kept with the property (it was overwritten on every recalculation), and the result bar shows the agency's figure.
- **Compare an income type side by side:** pick any of 39 income and asset topics on the Summary tab to see the Fannie Mae, Freddie Mac and FHA rules next to each other, with links to the current guide pages, whether or not that income is in the file. A reminder shows when the summaries are more than six months old.
- **Agency rules rewritten from the current guides:** rental, departing residence, ADU, subject rent, short-term rental, the 45-day rule, employment gaps, offer letters, gifts (Fannie's 02/04/2026 donors) and reserves; every Fannie citation moved to the 2026 numbers (employment B3-3.2/B3-3.3, other income B3-3.4, self-employed B3-3.5 to B3-3.7, rental B3-3.8) with working links (several pointed at moved pages), and Freddie citations corrected (other income 5305.1, employed income 5303.1).
- **Employment gap and offer letter check** on the W-2 tab: the gap between jobs against each agency (Fannie: no gap over one month in the last 12 months with more than one job; FHA: six months back at work and two years before an extended absence), and an offer letter's extra reserves (Fannie option 2: six months' PITIA or the months to the start date plus one; Freddie option one: housing and debts times the months plus one).
- **Guidelines page:** the Freddie Mac Guide's selling chapters are now searchable offline (546 sections), with new most asked questions for the rental changes, a list of what each refresh changed, and a **Check for changes** button (Claude with web search of the official sites, your own key) with a reminder every six months.
- **One OCR reader everywhere, and a better one:** the shared reader now straightens tilted pages and turns sideways or upside-down pages upright before reading (from Ghost Calligrapher's reader), and every page that reads documents uses it with the money clean-up: Income Calculator, Document Center, Loan Suite, Document Builder (approvals), bank statements and the Documents page organizer (which used plain Tesseract, reduced pictures to 1800 pixels and rendered scans at a low resolution).
- **Document Builder approvals:** a section heading OCR garbled ("Prior to Apptoval (PTA) Conditives:", "(PTD)-Conditions") no longer loses its conditions or files them under the wrong stage, and a category read with ~ for its dash or a stray quote before it is split correctly.
- **Real OCR** (tests/ocr-real.mjs, the suite reader on drawn pages): printed 95 of 96 figures, scanned 91 of 96 (90 before), phone photos 72 of 96 (69 before), and pages photographed sideways or upside down 92 of 96 (unreadable before); on the printed, scanned and photo pages 11 wrong figures (15 before), the rest left blank or flagged. The Loan Suite's own reader on the same text: 176 of 200.
- **Document Builder approvals** (tests/ocr-builder.mjs, 20 approvals printed, scanned, photographed and turned): every header field read (140 of 140); conditions 185 of 194 found (180 before) and all 185 under the right stage (178 before); scanned approvals 50 of 50 (47 before).
- **Documents page organizer:** gift letters, flood insurance, HOA statements, leases, rent schedules (Form 1007) and contractor estimates have their own type (they were filed as Other, and flagged as duplicates of each other). 19 kinds of documents drawn as scanned pictures, one of them sideways, put through its own file box and "Local OCR + detect all": 19 of 19 typed right (tests/ocr-organizer.mjs).
- Tests: tests/ocr-real.mjs adds turned pages and scores the Loan Suite's own reader; tests/ocr-builder.mjs (new) slams the Document Builder's approval reader; tests/ocr-organizer.mjs (new) the Documents page organizer; they run in the page (see their headers).

## Release 57.32 - every OCR dropdown choice lands in its form field
Every choice in the document dropdowns was tried (tests/ocr-dropdowns.mjs): the Document Center's 50 "Send to" destinations and the Income Calculator's 184 "Goes to" choices (every slot of the W-2, Schedule C, K-1 / 1120 and Schedule E worksheets, in every year column, onto an existing worksheet and onto a new one). Each value must reach the file, show in the form field the user edits, and still be there after the page's own refreshes.
- **Lender fees from a Loan Estimate or fee sheet now stay.** The suite's fixed-fee rule (origination $2,250, processing $0 on every scenario) put them back within a second, and the note meant to keep them was written to a copy of the loan file that was then replaced. (The 57.30 notes said these fees were kept; they were not.) A fee sent from a document is now recorded in the loan file before it is set, and the fixed-fee rule leaves a fee that matches that record; a fee typed by hand still goes back to the company's $2,250.
- **Seller credit in dollars counted as $0** when it was entered on the main form: its "dollars" choice saved the mode as "amount", and the calculation only read a dollar credit in "dollar" mode. Both names now count (older files keep working) and the form saves "dollar". A seller credit sent from a contract also switches the credit to dollars.
- **Rent for units 2 to 4** sent from a document raises the file's unit count when it is lower, so the rent is used and its field shows.
- **Form 1120 and 1120-S K-1 documents** now make the entity worksheet a C corporation or an S corporation (every new entity worksheet stayed a 1065 partnership, so a C corporation's taxable income, tax and NOL went onto lines that form does not show or count). A "Goes to" choice only a 1120 has makes it a 1120; a worksheet that already holds figures keeps its form, and you are told.
- **Schedule E figures applied from a document** show in the worksheet at once (they were moved into their year column after the worksheet had been drawn).
- Results: Income Calculator 184 of 184 "Goes to" choices on the worksheet and in its input, 3 of 3 entity forms, 11 of 11 Income Calculator destinations; Loan Suite 39 of 39 destinations in the loan file and still there after the page's refreshes, each shown in its form field (retirement assets and gift funds on the Qualify page, unit rents on the Rental page).

## Release 57.33 - origination is always $2,250 and processing $0
- **The company fee wins again.** Origination stays $2,250 and processing $0 on every scenario, whatever a document says. The 57.32 exception that let a fee read from a Loan Estimate or fee sheet replace them is removed.
- **The two fees are no longer offered as document targets:** "Origination fee" and "Processing / underwriting" are gone from the Document Center's "Send to" list, from its fee-sheet and Loan Estimate reader, and from the AI document import (its field list, prompts and name matching). Origination points, appraisal, credit report, title and the other closing costs are still read and placed as before.

## Release 57.34 - income documents battle-tested: every layout payroll services and the IRS print
A new test, tests/ocr-income-battle.mjs, reads the income documents a loan file really holds in the layouts they come in: ADP, Paychex, Gusto (salaried), Workday, Dayforce, two-column and commission pay stubs; the IRS W-2 grid, a box-by-box W-2 summary and a filled-in W-2; The Work Number and Fannie Mae Form 1005; the IRS Schedule C and Schedule E pages (two properties, two expense columns, blank and zero lines, dotted leaders, wrapped instructions) and tax-software summaries; the IRS K-1 (1065) and K-1 (1120-S); Form 1120; Social Security, 1099-R and pension letters. Each goes through four levels of OCR damage (clean, light, heavy, and brutal: "$" read as "S", table rules read as "|", letters misread inside labels, a value pushed to the next line), and every reader that takes income documents reads it: the Income Calculator, the Loan Suite's Documents pages and the Document Center. It runs in npm test.
- **Before (round 1):** 65.3% of figures read, 4,779 wrong figures. **After (round 2, 26,400 new documents from three new seeds, 100 per layout and level):** clean 100% of figures and none wrong; light 99.9 to 100% and none wrong; heavy 99% with at most 1 wrong figure in 5,280 documents; brutal about 96%. The Document Center sorts every document into the right kind.
- **Real OCR (tests/ocr-real.mjs, run({src: 'income-battle'})):** the battle documents drawn as page images - printed, scanned, a phone photo, and a page turned sideways or upside down - and read by Tesseract. Round 1: 570 of 668 figures (85.3%), 35 wrong. Round 2 (new documents): 619 of 692 (89.5%: printed 95%, scanned 90%, turned 92%, phone photo 80%), 8 wrong; a third set 579 of 668 with 1 wrong. What is still wrong is OCR reading a digit as another digit (52,698 as 52,608), which no reader can catch. run({keep: true}) keeps the OCR text and rescore() scores it again with the reader on disk.
- **What real OCR does that the reader now handles:** a space after the decimal point ("32. 87", "$ 123, 520. 08"); a semicolon, slash or colon for the comma ("2;022", "20/ 591", "61:268.00"); the decimal point lost from a grouped amount ("145,92148"); a comma read as a space on a row by itself ("148 983.24"); a speck before a year row or a line number; "Period" misspelled ("Peri0d", "Petiod", "Ray Period"); a date range whose dash OCR read as "0" or "- -"; "§" for "%". A Work Number year goes to its own column by year (a row OCR could not read moved the older years up a column), and a year or a Form 1005 column whose figures do not add up to its own total is shown but not applied. A pay period end OCR could not read is left blank rather than taking the period start or the pay date; a pay stub YTD below the period's own figures, or 0, is left blank; a W-2 box printed without cents beside boxes with cents, and a tax-form amount with cents on a form printed in whole dollars, are shown with "check" rather than applied; a blank form line that carries its own line number stays blank ("12 Depletion . . 12 -0-", "21 Depletion . . 21").
- **Pay stubs:** a deductions column OCR read onto the earnings line no longer gives a tax or 401(k) figure as the year-to-date pay (nor the deduction's YTD pushed to the next line); Workday's dates on each earnings row are no longer read as the rate; a stub with no rate column (Dayforce: current and YTD hours and amounts) no longer gives its hours as the rate; rates keep their four decimal places (25.4875); the pay period end is the date after its label ("Check Date: 10/16 Period End: 10/11" read the check date; "Pay Period: 09/28 - 10/11 Pay Date: 10/16" read the pay date), the end of a range, dates written "Oct 15, 2026", and a header row of dates with the dates on the row below (Workday).
- **W-2:** a box's amount is matched to its column counting from the right, so an address beginning with a number ("14 Elm Street ... 5 Medicare wages") no longer gives box 6 for box 5.
- **Fannie Mae Form 1005** is read: the current base pay (item 12A) and its checked pay period, the date of employment, "Year To Date Thru", and the earnings by pay type into year to date / past year / past year (it read nothing, and could take the oldest year's base pay as the current one).
- **Tax forms:** on a two-column row only the amounts before the next item count (a blank depletion line took "20b Other business property 6,000"; a blank Form 1120 line read its own line number, "21 Depletion . . 21" gave $21); "Add lines 5 through 19" no longer reads 19; a line's amount after the line number counts even when it looks like a year (Schedule E insurance of 1,930 was skipped as the year 1930); an amount at the end of a wrapped instruction row is found after the item's own number ("} 31 55758"); square footage in the Schedule C line 30 instructions is no longer read as the home office deduction; line 44a business miles; the Schedule E days table (property A's fair rental and personal use days, which read property A's rental days as the personal use days).
- **K-1:** under a two-column label row the left box's amount is used (box 1 ordinary income took box 14's self-employment earnings); guaranteed payments are line 4c (it read 4a); the profit share is the end of the year's, not the beginning's; the 1120-S K-1's distributions (box 16 code D) are read; a "Page 1 of 2" line between a label and its amounts is skipped.
- **Form 1120:** taxable income is line 30 (it read line 28, before the NOL), the NOL is line 29c (it read 29a), and every line is read as a tax form.
- **OCR clean-up** (the Income Calculator's and the Document Center's): an "S" in front of an amount is a "$" read wrong when the amounts beside it carry a "$" or an "S" too (S29,508.30 read $529,508.30); on a row whose other amounts carry no sign it stays a 5. A split amount before a K-1 box code or the next item ("3, 069 A", "1, 098. b Other") is one amount; two Schedule E property columns ("621 803") are no longer joined into one figure; "13 1,353 21 Repairs" keeps $1,353 (the 21 is the next item's number), while "1,523 34" on a pay stub with cents is $1,523.34. One trade-off: "S30.00" alone on a row of a document that uses "$" signs reads $30.00; it is only $530.00 when OCR both dropped the "$" and read the 5 as an S.
- **One reader everywhere:** the Loan Suite's Documents pages had an older copy of the income reader (none of the tax-form fixes since 55.13). assets/income-reader.js is now built from the Income Calculator's reader (tools/build-income-reader.mjs; npm test checks it is current) and loaded on the 23 Loan Suite pages, and their reader hands the work to it.
- **Document Center:** a Work Number report is a verification of employment (it was filed as a pay stub: "Pay Period" appears in it), a Schedule C that mentions Form W-2 is a tax return, Form 1120 and the K-1 by their titles, and a Social Security notice of award or a pension benefit statement as income.
- The older OCR slam (tests/ocr-slam.mjs) reads more than before at every level (clean 7,029 of 7,030, light 7,021 of 7,023, heavy 6,911 of 7,075) with 5 wrong figures instead of 7.

## Release 57.35 - a progress bar on every OCR, and a second reading with RapidOCR
- **Progress bar everywhere:** every page that reads documents (Loan Suite pages, Income Calculator, Quick, Document Center, Doc Organizer, Document Builder) shows a bar across the top and a card while OCR runs: the document, the engine, page X of N, the percent and the time left, and a note when it is done. It comes from assets/rapid-ocr.js and the shared reader in assets/doc-center.js, so every OCR button gets it.
- **Press again for RapidOCR:** reading the same pages a second time uses RapidOCR - the PP-OCRv4 text detector and recognizer RapidOCR ships, run in the browser with onnxruntime-web (downloaded once, about 15 MB, from huggingface.co/SWHL/RapidOCR, then kept in the browser cache). A third reading goes back to Tesseract. The card says which engine read it and what the next press will use.
- Measured on the income battle pages (tests/ocr-real.mjs run({engine: 'rapid'})): RapidOCR read 488 of 692 figures (70.5%, 26 wrong) against Tesseract's 619 (89.5%, 8 wrong) - weakest on phone photos - so Tesseract stays the first reading and RapidOCR is the second opinion.

## Release 57.36 - RapidOCR better on photos, in a background worker, and a second opinion only where it pays
- **RapidOCR on photos:** a tilted photo is straightened by its own text lines before reading (a 1 degree tilt made each line's box so tall that the text was read too small and characters dropped); word spaces come from the blank gaps between letters rather than the model, which ran words together and split numbers ("Employer'sname", "5,07 8.64"); a number split into two boxes is joined; photo specks are no longer read as text. On the income battle photos RapidOCR reads 90 to 98 of 173 figures (73 before).
- **A background worker:** RapidOCR now runs in a Web Worker (the same assets/rapid-ocr.js), so a long page never freezes the screen; where a worker cannot start it runs on the page as before. Its pauses no longer slow to a crawl when the tab is in the background.
- **Tesseract first, RapidOCR where it pays:** the first reading is Tesseract. On a small file (up to 5 pages) a page Tesseract was unsure of (under 60) is read again by RapidOCR and its reading kept when clearly surer; a long file is left to Tesseract alone (RapidOCR costs about 10 s a page). Pressing again still reads the whole document with RapidOCR. On the battle photos this mix reads 140 of 173 figures with 5 wrong at 2.5 s a page.
- RapidOCR alone on all 176 battle pages: 442 of 692 figures, 17 wrong (print 128, scan 103, photo 90, turned 121) - it stays the second opinion; Tesseract remains better on print and scans.
- tests/ocr-real.mjs: run({engine}) picks the engine ('tesseract', 'rapid', or '' for the automatic mix); a JPEG page no longer hangs in a background tab.

## Release 57.37 - a full test run over every page, calculation and document, and what it found
- **A loss printed with a minus sign is a loss:** a Schedule C line 31 read as "31 -18,088" was taken as a profit of 18,088 (the 57.34 rule for a dash glued to a line number, "20- 89,286.", also caught a minus after a space). Now only a dash right against the line number is dropped. Income Calculator, the standalone page and the Loan Suite's shared reader (assets/income-reader.js).
- **A W-2's tax year is the year on the form:** the year was the largest 20xx number anywhere on the page, so a street number ("2075 MAIN ST") or the last four of an SSN ("XXX-XX-2091") could become the tax year. It is now the year printed with "Wage and Tax Statement" / "Form W-2", else the latest believable year that is not part of an SSN, an address or another figure.
- **Switching Simple / Advanced / Encompass quickly no longer throws an error** ("Transition was aborted because of invalid state") when a switch is made while the last one is still animating.
- **The quote summary's Hide button keeps its buttons on screen:** hidden, the summary column is 160 px but its Compact / Expanded / Hide buttons needed about 200, so the page ran 56 px wider than the screen; they now wrap.
- **A wild loan term no longer freezes the suite:** typing a huge term (for example 99999999999 years) made the live summary's amortization table count through about a trillion months, and because the term is saved, every Loan Suite page then froze on opening until the browser's data was cleared. The table now uses at most 50 years, like the calculations already did.
- **Change notes say (blank), not undefined:** a field filled for the first time (a ZIP lookup filling the city) was noted as "undefined -> Schenectady"; it now reads "(blank) -> Schenectady".
- **The test run** (all passing after these fixes): npm test (OCR slam of 7,500 documents, income battle of 1,760 documents x 2 readers, page finder, engine equivalence over 3,000 files, financial regression, 4,000 random loan files, the deep matrix of 3,264 files across all 51 states x 2 programs x renovation x 1-4 units with 149,208 checks, 8,994 same-business checks, the quote screen); the income reader in the browser (about 17,600 checks a run, 4 seeds, both income pages: generated W-2s, pay stubs, VOEs, Schedules C and E, K-1s and 1120s in several layouts, the worksheet formulas, and piles of two years of documents placed on one worksheet each); every Document Builder x every style (7,420 checks: fields, previews, PDFs); and every page at desktop and phone width with every field and safe button exercised (74 page runs, 1,649 fields and 3,834 buttons, 16,487 actions, all passing; the run that found the frozen pages had 15 pages stop responding). Amounts under $100 printed without a comma or cents ("13 93") are still left for you to type, so a line number is never read as dollars.

## Release 57.39 - a signing block for the Document Builder, and one signing time on every dated line
- **Signing block (new look for any signature line):** Signatures > Look > "Signing block (Signed by, name, code)". A rounded frame holds the label ("Signed by"), the signature, the printed name and a footer line with the signing code: the first 16 characters of the SHA-256 fingerprint of the document's text as written before any signature was put on it, so the code says which version of the document was signed (change the wording and the code changes). Every part can be changed or left out: type a different label or none, a different printed name, your own footer (or leave it blank for the signing code, or a space for no footer), and switch the printed name or the frame off. The block can be dragged like any placed signature, in Print and in the PDF.
- **One signing time:** every line with Date ticked shows the same date - the "Signing date" under Signatures, or else the date the first line was dated. Date shown as 11/27/2026, 11/27/2026 without leading zeros, or 11/27/2026 | 8:33 AM PST with a signing time and time zone.
- Loads with doc-builder.js?v=57.39 (mt-build-lazy.js?v=57.39 on the 23 pages that load it).
- Test: tests/doc-builder-signing.browser.js - every builder x every style with signature lines (43 looks, 100 lines): a block on every line, one code per document that changes with the wording, the same signing time on every dated line, every part removable or editable, Download PDF; 255 of 255 checks pass.

## 2026-12-04 - Release 57.40 - pages that hold still while loading, quicker typing, figures on one edge
- **The Quote screen no longer jumps while it loads:** its stylesheet was only asked for once the screen had drawn itself, seconds into a slow load, and the whole screen re-laid out when it arrived. It now loads with the page (same file, same cache key). Layout shift on a throttled phone load: loan-suite-quote.html 0.53 to 0.03, full-suite.html 0.53 to 0.03; the Quote page is ready about half a second sooner (7.5 s to 7.0 s) and is blocked for 1.4 s instead of 2.0 s.
- **Quick no longer jumps either:** the Quick Income Worksheet was drawn open and folded by its script half a second later, moving everything under it. It now starts folded and opens at once when you left it open (layout shift 0.21 to 0.003 on quick.html; also index.html and quick-income.html).
- **Typing recalculates faster:** every dollar and date figure (115 places in the suite's scripts) built a new number or date formatter each time it was shown. Each page now keeps the formatters it has used, which gives exactly the same text. One keystroke, with the recalculation and redraw it causes: Income Calculator 4.0 to 2.3 ms, Quick 2.6 to 1.5 ms, Quote 10.7 to 8.0 ms (desktop; a phone takes about four times as long, so it saves about four times as much).
- **Income Calculator figures on one edge:** amounts typed into the worksheet tables (W-2 earnings and the others) are right-aligned, on the same edge as the totals and averages printed under them.
- **Quick:** the salary field takes the whole row while Hours / week is hidden, like the fields under it; the worksheet's subtitle no longer repeats "Optional" next to the optional tag.
- **Income Calculator motion:** its 13 `transition: all` rules name what they animate (colour, border, shadow, opacity, movement).
- tools/polish-pages.py applies all of this to the generated pages (run it after a rebuild; running it again changes nothing, `--check` reports a page that needs it). tools/fast-format.js is the formatter code; tests/fast-format.mjs (now in npm test) formats 5,816 combinations of values, locales and options with the browser's own methods and with fast-format: all identical, in Node and in Chrome.

## 2026-12-08 - Release 57.41 - Document Builder: leave any signature line off, and the P&L's accounting basis
- **Any signature line can be left off (every document):** each line under Signatures has an × that takes it off the page - the preview, Print and the PDF. The line goes with what belongs to it: its row (the name under it and the row's own Date line), a table cell's contents, or, for a line standing alone in a letter, the line and a "... Signature" caption under it. A line that shares its row with another signature line leaves its space, so the other one stays where it was. A line left off shows crossed out with **Put back**; a Date line that went with its row says so. Lines keep their numbers, so a signature put on line 3 stays on line 3.
- **Profit and loss - Signature lines:** a new choice next to Prepared by: the preparer, and the owner when someone else prepared it (as before); preparer only; owner only; or none. An owner name brought in from the loan file no longer has to appear on the statement.
- **Profit and loss - accounting basis can be left off:** pick **None** (or leave it blank) and the heading shows only the period. A blank basis used to print a stray " · basis". A basis typed as "Cash basis" is no longer printed as "Cash basis basis". The period line also prints only what is filled in.
- Loads with doc-builder.js?v=57.41 (mt-build-lazy.js?v=57.41 on the 24 pages that load it).
- Test: tests/doc-builder-lines.browser.js - every builder x every style with signature lines (43 looks, 110 lines): × takes each line off, Put back restores the page exactly, every line off leaves no line on the page, a signature stays on its line when an earlier line is left off, Download PDF; and the P&L basis and Signature lines choices. 180 of 180 checks pass.

## 2026-12-08 - Release 57.42 - the Signatures list keeps up with names typed in
- **Document Builder:** a name typed in that adds or changes a signature line (an owner, a second borrower, a co-signer) now shows in the Signatures list - with its × - as soon as the page shows it. Before, the list caught up only when the form was next redrawn, so a line just added could not be left off straight away. The list is not redrawn while you are working inside it.
- Loads with doc-builder.js?v=57.43 (mt-build-lazy.js?v=57.43 on the 24 pages that load it).
- Test: tests/doc-builder-lines.browser.js checks it (181 of 181 pass); tests/doc-builder-signing.browser.js 255 of 255.

## 2026-12-08 - Release 57.43 - CPA letter: reads a whole tax preparer's letter, and a Centered letterhead style
- **CPA / tax preparer letter - reads a letter written for the client:** drop a tax preparer's letter (scan, photo, PDF or text), with or without the IRS e-file acknowledgements (Form 9325) behind it. Besides the preparer's name, firm, address, phone, fax, email and PTIN, it now reads a firm name set over several lines and the legal name under it, a floor or suite line between the street and the city (a raised "2nd" read as "2M" is put back), the client on the "Re:" line, the preparer under the sign-off and their role (tax preparer, CPA, enrolled agent), whether it is written as I or We, how the business files (Schedule C, LLC, partnership, S or C corporation) and since when, the tax years the IRS accepted, the statements the letter makes (switched on, the others off), the source documents named, the closing sentence and the sign-off. The firm's phone and website come from the letter, never from the IRS pages. A letter about someone other than the clients already entered gives only the preparer's details, and says so.
- **New style - Centered letterhead:** the firm's name stacked in bold in the middle with the address, phone and email under it, the date centered, a "Re:" line, "To whom it may concern," one indented paragraph in the letter's words (the preparer for the client, how and since when the business has operated, good standing and current with all tax filings, the IRS acceptance letters attached for the prior years, income substantiated from source documents), the closing sentence centered and the sign-off and name on the right, in Times. Its signature line can be signed or left off like every other.
- **Two new statements** for every style: IRS e-file acceptances attached (Form 9325), and income checked against source documents (W-2s and 1099s, or what you type). A **Firm legal name (second line)** box is added under Firm.
- Loads with doc-builder.js?v=57.43 (mt-build-lazy.js?v=57.43 on the pages that load it).
- Test: tests/doc-builder-cpa-read.browser.js (sample data: the reader on a letter with acknowledgements, an older letterhead and acknowledgements alone; the drop box with a text file, a letter about someone else and a picture read with OCR; the Centered letterhead look in I and We; the new statements in another style; Download PDF) - 34 of 34 pass. tests/doc-builder-lines.browser.js 184 of 184 (44 looks); tests/doc-builder-signing.browser.js 260 of 260.

## 2026-12-08 - Release 57.44 - Guidelines: recent agency changes (2025-2026)
- **Guidelines - Recent guideline changes:** 25 agency changes from 2025 and 2026, newest first, each in a few plain lines with when it was announced, when it takes effect and a link to the official source. Freddie Mac: self-employed tax return years by occupancy, LTV and score (Bulletin 2026-16), HomeOne, moved manufactured homes, assets as income (180 months), large deposits and gifts, income starting after the Note date, written analysis, 7-10 financed properties, ADUs, 2-4 unit LTV and military pay. Fannie Mae: verbal VOE and K-1 income (SEL-2026-09), rental income (SEL-2026-08), IRS installment agreements, the income chapter reorganization, ADUs and manufactured homes, limited cash-out cash back, MH Advantage and life estates. FHA: delinquent child support screening (ML 2026-14). Condo project and insurance changes for both. Also the 2027 conforming loan limits, USDA income deductions and PITI ratio, the 2026 government shutdown guidance and TPS for Ethiopia and Somalia.
- The six newest are on the start screen and the rest are one click away; each opens in the reader. Search finds them too, and their result cards say **Change** with the date.
- Loaded after the stored guides (assets/guidelines/updates.js), so MiniLM meaning search still lines up with the stored guides; the new entries are found by their words. The index line counts them on their own.
- Test: tests/guidelines-updates.browser.js - 20 of 20 pass.

## 2026-12-08 - Release 57.45 - Document Builder: VOE request (Form 1005 layout, Part I only), read from what you drop, with an income check
- **New document - VOE request:** a Request for Verification of Employment in the Form 1005 layout lenders send straight to the employer, laid out like the forms loan systems print: the loan number at the top right, bold typed entries, Part II in three columns. You fill in Part I - the employer's name, address and phone (item 1); your name, the lender, address, phone, fax and email (item 2); your certification that the form went straight to the employer; your signature line, title, date and loan number (items 3 to 6, the date left blank unless you type one); and the applicant's name, address and employee number (item 7). Item 8 is left for the applicant to sign, or reads "See attached borrower's authorization" (the wording can be changed).
- **The employer's parts stay blank:** Parts II to IV - date of employment, position, pay, year-to-date and past-year earnings, overtime and bonus, raises, remarks, previous employment and the employer's signature - always print empty for the employer to complete and return to the lender. The builder has no boxes for them, a signature can go only on your item 3 (and the cover letter) and cannot be dragged elsewhere, and Edit on page is off for this document.
- **One form per employer** (up to 6): the forms start from the Income Calculator's jobs (each with its borrower), or one per borrower, and the lender block from your saved details (company, address, processor or loan officer, phone, fax, email). Employer addresses take street suggestions.
- **Cover letter layout:** a letter from you in front of each form - the employer's address, a RE: line with the applicant and loan number, which parts to complete, a return-by date and method, not to send it through the applicant, your contact details and signature, and an enclosure line. The wording can be rewritten with {applicant}, {employer} and {lender} filled in.
- The Privacy Act notice, the instructions and the certification line can each be left off; the footer can be changed. The form fits on one sheet at full size.
- **Drop a VOE, a request or an income worksheet on it** (PDF, screenshot or photo, the Income Calculator's saved .json file, or its Excel export):
  - **A filled-in request or a VOE (Form 1005):** Part I is read by where each word sits on the page, since items 1 and 2 (and 7 and 8) share their lines: the employer's name, attention line, street, city, phone, fax and email; the applicant, address and employee number; the loan number; and item 8's "See attached borrower's authorization". The form for that employer is filled in, or a new one is added. The item 5 date is not taken. Your saved lender details are kept; when the document names another lender, a button uses its lender, sender, title, address, phone and fax instead.
  - **A completed VOE:** the date of employment (item 9), the pay and the box ticked for its period (12A), the average hours (15), and the year-to-date and past-year earnings (12B). These are worked out the way the Income Calculator does it, only to check the income. They are never printed on the request, and Parts II to IV still print blank.
  - **An Income Calculator worksheet:** one form per job with its borrower, and the same check. The worksheet can be the saved file, the Excel workbook, its Download PDF, or a screenshot of its report and summary pages. The DTI uses the worksheet's housing payment and debts.
- **Income check (on screen only):** for each form it shows the qualifying monthly income and its parts, with the calculator's note on the method. It is checked against the income the loan uses: a figure you type, else the worksheet's, else the Income Calculator's figure for that employer on the same page. The verdict is "Supported" (with any amount to spare) or "Short by $X a month". It then shows the DTI with the verified income against the agency's limit (DU and LPA 50%, FHA 31% / 43%, VA 41%): passes or over the limit. "Clear the income check" removes it. The check is kept with the draft.
- **The Income Calculator's math, shared:** new assets/income-calc.js is generated from income-calculator.html by tools/build-income-calc.mjs (its calcW2, calcTotals and DTI limits, untouched), so the builder works out income exactly as the calculator page does. `npm test` checks that it is current (`node tools/build-income-calc.mjs --check`).
- **Reading by position:** doc-center.js has a new MTDocs.readWords, which gives each word with its place on the page: from a PDF's text layer, or OCR of a picture or a scanned PDF. Before OCR, a form's ruled lines are taken out so a figure typed on a line reads as itself. doc-center.js?v=57.45 on every page that loads it, and the same copy inline in income-calculator-standalone.html.
- Signature lines can carry their own name from the layout (the form's "3. Signature of Lender"), and an address suggestion in a list row now fills that row's street and city line.
- Loads with doc-builder.js?v=57.45 (mt-build-lazy.js?v=57.45 on the 23 pages that load it, and the inline copy in income-calculator-standalone.html).
- Test: tests/doc-builder-voe.browser.js (sample data only) - 39 of 39 pass. New tests/doc-builder-voe-read.browser.js - 43 of 43 pass. It uses sample documents the test makes itself: a drawn request and a completed VOE as screenshots, a request PDF with a text layer, and the Income Calculator page's own .json, Excel and Download PDF of a sample file, including a DTI over the limit. It checks the income against income-calculator.html's own calcW2. tests/doc-builder-lines.browser.js 192 of 192, tests/doc-builder-signing.browser.js 272 of 272, tests/doc-builder-cpa-read.browser.js 34 of 34. npm test passes. test-static.mjs passes.
## 2026-12-08 - Release 57.46 - VOE request: the form ruled like Form 1005, an Applicant section, paystubs, Open in Ghost Calligrapher; each job's own borrower on the income report
- **The form, ruled like the Form 1005 lenders send:** every column line, row height and heading band is measured from the printed form - Part I's 48% / 24% / 54% / 75% columns, the 12A pay box over four rows with its check boxes and $ line, the 12B heading beside Rations, item 13's military pay column, items 14 to 19 down the right with the gap the form leaves after each number, the Part III underlines for Base, Overtime, Commissions and Bonus, and the Part IV heading with the penalty notice. Labels use the form's spacing, the fixed one-line wording (the "I have applied..." line, items 15 to 19) stays on one line, and the instructions always read as the form prints them. Overlaid on the printed form, the lines and labels land in the same places.
- **Item 7 - no more report headings in the name:** a verification report's heading read on the borrower's line ("VERIFICATION SERVICES" and the like) is no longer taken as part of the name - in the Income Calculator's VOE reader (income-calculator.html, and assets/income-reader.js generated from it), where the builder picks up a name, and in drafts already saved. The reader also keeps a middle initial written without a period.
- **An Applicant section on each form:** each form card has an **Employer - item 1** group and an **Applicant - item 7** group: the applicant's name (with the file's borrowers to pick from), street (with address suggestions), city / state / ZIP and employee or badge number, and a **Clear applicant** button. An address saved on one line is split into street and city. Item 7 prints the name with the employee number, then the street, then the city. The form says when the applicant's address is still blank.
- **Drop a paystub** (PDF, screenshot or photo): the employer and its address fill item 1; the employee's name, number and mailing address fill item 7; and the rate, pay frequency, hours a week, year-to-date pay, period end and hire date make a job for the **income check**, worked out with the Income Calculator's own calcW2 (shown on screen only, never printed). The frequency is the stub's label, else the pay period's length (7 days weekly, 14 bi-weekly, 15-16 semi-monthly, 28-31 monthly), and the stub's hours are turned into hours a week. A screenshot is read row by row from where each word sits, so a column of labels read apart from its amounts still lines up.
- **From the Income Calculator:** the loan number comes across to item 6 (from the calculator on the page or a saved .json file), and on income-calculator.html the pay-stub tab's employer and employee addresses and employee number fill the form that names them.
- **Open in Ghost Calligrapher:** a new button beside Download PDF builds the PDF and opens it in Ghost Calligrapher's sign view - nothing is downloaded and nothing leaves the browser: the PDF goes into the browser's recent-files store that Ghost Calligrapher (same site) lists, the record ghost-bridge.js keeps for a download. The tab opens inside the click so a popup blocker lets it through; if it is blocked anyway, the button turns into "Ready - open in Ghost" for one more click. It works for every document in the builder.
- **Income Calculator report - each job's own borrower:** the W-2 and Schedule C pages and the detail pages of the income report (and its Download PDF) name the borrower each job, business or entity belongs to - Borrower 2's job shows Borrower 2 - instead of the file's first borrower on every page. income-calculator.html and income-calculator-standalone.html.
- Loads with doc-builder.js?v=57.46 (mt-build-lazy.js?v=57.46 on the pages that load it, and the inline copy in income-calculator-standalone.html); income-reader.js?v=57.46.
- Test: new tests/doc-builder-voe-paystub.browser.js (sample data only) - 27 of 27 pass: the heading dropped from a saved draft and in the reader, the address split, the Employer and Applicant sections and Clear applicant, a paystub PDF (hourly, 14-day period) and a paystub screenshot (salaried, semi-monthly) checked against calcW2, nothing from them printed, and Open in Ghost Calligrapher (the record Ghost reads, the tab, a blocked tab). tests/doc-builder-voe.browser.js 39 of 39, tests/doc-builder-voe-read.browser.js 43 of 43 (its worksheet PDF now names each job's own borrower), tests/doc-builder-lines.browser.js 192 of 192, tests/doc-builder-signing.browser.js 272 of 272, tests/doc-builder-cpa-read.browser.js 34 of 34. Opened end to end with Ghost Calligrapher served on the same origin, the VOE PDF opened in its editor. npm test passes.

## 2026-12-08 - Release 57.47 - VOE request: a mini Income Calculator beside the forms; the reader takes a completed Form 1005, a payroll earnings verification and an employer's letter

- **A mini Income Calculator beside the forms:** the VOE request's income section is always there now. Each job has the Income Calculator's Employment Record boxes - type of income, pay frequency, rate or salary, hours a week, hire date and paystub end (YTD thru) - and an earnings table (base, overtime, commissions, bonuses, other) for the year to date and the two years before, its headings following the YTD date. What a document gave is filled in, every figure can be typed or changed, and the income is worked out as you type with the calculator's own calcW2, shown under each job's boxes and in the check. A form with nothing dropped on it has **Work out the income for form N** to type the figures in by hand; **+ Another job at this employer** adds a job (the form's income adds them up), and a job can be removed. A blank YTD date is read as today, and a job with no year-to-date earnings says its base pay comes from the rate. Nothing here is printed: the request still fills Part I only.
- **A completed Form 1005:** the period ticked in item 12A is read from the box with ink in it when the X is drawn on the page rather than typed (new MTDocs.inkAt in doc-center.js renders the page and measures each box), and words such as "biweekly" in the remarks no longer decide the period. A date of employment typed a little above its label's foot is read (a line belongs under a label by its middle), and item 12B is read by where each figure sits - year to date and both past years; base pay, overtime, commissions and bonus - with its Thru date as the YTD date.
- **A payroll system's earnings verification** (a table of years, one job a page, as a city or state payroll prints it): the employer from its heading, the employee from "LAST, FIRST" with the address (capitals made plain, state codes kept), the start date, the rate and its period, each year's earnings by type (regular to base; overtime, commission and bonus; the rest to other) and the day it was completed as the YTD date. Several jobs at one employer go on one form. A rate per day is noted and the year to date is used instead; negative other earnings and a job with no earnings in either past year are flagged.
- **An employer's letter:** the employer from "employed by ...", its street, city and phone from the letterhead, and the employee from "Employee name:" or the RE: line fill items 1 and 7; the salary and hire date go to the income check.
- Loads with doc-builder.js?v=57.47 (mt-build-lazy.js?v=57.47 on the pages that load it, and the inline copy in income-calculator-standalone.html) and doc-center.js?v=57.47 (inkAt also in the standalone page's inline copy).
- Test: new tests/doc-builder-voe-calc.browser.js (sample data only) - 30 of 30 pass: a completed Form 1005 with its 12A X drawn (Annual, then Hourly) and remarks saying "biweekly", the date of employment typed close under its label, 12B and its Thru date; the mini calculator's boxes holding what was read, typed figures and dates worked out again by calcW2, another job added and removed, a form worked out by hand; nothing from it printed; a two-page payroll verification (a yearly job and a per-day job, negative other earnings); and an employer's letter. tests/doc-builder-voe.browser.js 39 of 39, tests/doc-builder-voe-read.browser.js 43 of 43, tests/doc-builder-voe-paystub.browser.js 27 of 27, tests/doc-builder-lines.browser.js 192 of 192, tests/doc-builder-signing.browser.js 272 of 272, tests/doc-builder-cpa-read.browser.js 34 of 34, tests/guidelines-updates.browser.js 20 of 20. npm test passes; the static check passes.

## 2026-12-08 - Release 57.48 - VOE request and the Income Calculator both ways: send the ticked jobs to the calculator, fill out the request from the calculator, compare the two; more of a completed VOE is read

- **Every part of the Employment Record in the mini calculator, with ticks:** each job has the borrower, job title, type of income, pay frequency, rate, hours a week, longevity, a bonus paid once a year, the "YTD below the base" choice, hire date, paystub end, Auto or Choose for each, notes, and the earnings table with shift and weekend differentials, swing time and retro pay in the year to date. A tick on each job (**Use this job**) and on each income type decides what counts: unticking a type switches the job to Choose for each with that type Not used, and ticking it again picks an average. Choose for each lists every method with its amount and marks the recommended one, takes an override amount, and has **Use the recommended methods**. The figure is always the Income Calculator's own calcW2, and the job says why a type with earnings is not counted. An unticked job is shown as not counted.
- **Send the ticked jobs to the Income Calculator:** they go onto the W-2 tab, updating the record for the same employer, title and borrower instead of adding a second one, and a blank borrower name is filled in. On a page without the calculator (the Full Suite) they wait in this browser and go onto the W-2 tab when the Income Calculator is next opened.
- **Fill out VOE request** on the Income Calculator's W-2 tab, and **Fill from the Income Calculator** in the builder: one form per employer with the employer and applicant (Part I) filled in, and the calculator's jobs in the income check. A VOE already read for a form is kept. Nothing from the calculator is printed.
- **The Income Calculator compared with the VOE:** when a completed VOE comes back, a table sets the calculator's figures beside the VOE's - base pay a month, hire date, year-to-date date, year-to-date items, the two past years, each part counted and the qualifying income - and marks each difference with its amount. It is shown on screen only and never put on the request; the calculator changes only when jobs are sent to it.
- **More of a completed VOE is read** into the job and its notes: item 10 as the job title; 11; 13 (military pay, noted and flagged, not counted); 14 (the Yes / No boxes read from the ink on the page - overtime or bonus "No" leaves that income out); 16 to 19 (next and last pay increase - a raise after the year-to-date date is flagged); 20 (remarks); Part III (the previous job, flagged); and Part IV (who completed it, their title and phone, the date, and whether the signature box has ink in it - a blank box or no date is flagged). The 12B total is checked against its lines. An employer's letter's "Position/Title" line gives the job title, with or without a bullet before it.
- **Tracking on each form,** on screen only: sent, follow-up and received dates, **Mark sent today** (follow up three business days later), a status that says when a follow-up is overdue, and "Follow up now" in the summary. **Email the employer** opens a message to the employer's email with the cover letter and your signature.
- A pay statement waiting for the Income Calculator is now put on the W-2 tab when the Income Calculator opens, without opening the Document Builder first.
- Loads with doc-builder.js?v=57.48 (mt-build-lazy.js?v=57.48 on the pages that load it, and the inline copy in income-calculator-standalone.html).
- Test: new tests/doc-builder-voe-push.browser.js (sample data only) - 48 of 48 pass: the W-2 tab's button filling one form per job with nothing from the calculator printed; a completed VOE compared line by line; items 10, 13, 14 (drawn X marks), 18 to 20, Part III and Part IV (signed and unsigned, dated and not) read and flagged; a 12B total that does not add up; every mini calculator field, the ticks, Choose for each, override amounts and the recommended methods matching calcW2; sending to the calculator twice without duplicating; the jobs waiting on a page without the calculator; tracking and the email. tests/doc-builder-voe-calc.browser.js 31 of 31 (adds the letter's job title), tests/doc-builder-voe.browser.js 39 of 39, tests/doc-builder-voe-read.browser.js 43 of 43, tests/doc-builder-voe-paystub.browser.js 27 of 27, tests/doc-builder-lines.browser.js 192 of 192, tests/doc-builder-signing.browser.js 272 of 272, tests/doc-builder-cpa-read.browser.js 34 of 34, tests/guidelines-updates.browser.js 20 of 20. Jobs sent from the Full Suite reached the Income Calculator's W-2 tab when it was opened. npm test passes; the static check passes.

## 2026-12-09 - Release 57.49 - VOE request: a PDF the employer fills in and signs; the answers they type are read when it comes back

- **Boxes the employer can type into:** Download PDF now puts an empty form field over every box of Parts II to IV - items 9 to 25 and 27 to 30, the 12B earnings grid with its Thru date and years, item 13's pay lines, and check boxes for 12A's pay period and item 14's Yes / No. The employer types their own answers in a PDF reader or an e-signature service and signs item 26, which has no field so the signature is theirs. Nothing is filled in for them, the fields have no border, and the page prints exactly as before. Each form's fields are named for it (voe1.i10, voe2.i10, ...), so a request to two employers keeps them apart.
- **On by default, in the Form section:** "Boxes the employer can type into in Download PDF" turns them off for a request that will be printed and faxed. When on, the cover letter adds "You can type your answers into the PDF before you sign it."
- **The answers come back:** a returned VOE that still has its fields is read from what was typed into them; one that an e-signature service flattened is read from the page as before. A ticked box counts as an X. Every PDF the app reads now picks up typed form fields, not only the VOE.
- **Reading fix:** the item 26 signature check stops before item 27's number, so the box's right-hand rule is not taken for a signature. Each field starts under its label's words rather than its item number, where a typed answer is looked for.
- Form fields are written with compression off: jsPDF 2.5.1 writes them as empty streams when it compresses, and PDF readers drop them. Pages without fields are compressed as before.
- Loads with doc-builder.js?v=57.49 (mt-build-lazy.js?v=57.49 on the pages that load it, and the inline copy in income-calculator-standalone.html) and doc-center.js?v=57.49 (readWords also in the standalone page's inline copy).
- Test: new tests/doc-builder-voe-fill.browser.js (sample data only) - 19 of 19 pass: the option and the letter; every field of Parts II to IV present, empty, borderless, check boxes where the form has boxes, none on item 26, each in its box; the page's text unchanged; no fields with the option off; two forms with their own fields; a VOE filled in with a PDF program (pdf-lib) read back - pay, period, hire date, 12B, title, item 14's ticked No, the raise, remarks, Part IV and its blank signature and date - and the same signed, dated and flattened. tests/doc-builder-voe.browser.js 39 of 39 (allows the new option), tests/doc-builder-voe-push.browser.js 48 of 48, tests/doc-builder-voe-calc.browser.js 31 of 31, tests/doc-builder-voe-read.browser.js 43 of 43, tests/doc-builder-voe-paystub.browser.js 27 of 27, tests/doc-builder-lines.browser.js 192 of 192, tests/doc-builder-signing.browser.js 272 of 272, tests/doc-builder-cpa-read.browser.js 34 of 34, tests/guidelines-updates.browser.js 20 of 20. npm test passes; the static check passes.

## 2026-12-09 - Release 57.50 - VOE request: the fillable PDF works in every PDF program, and a returned VOE is read from a scan or a photo into the income check

- **Check boxes that stay unticked:** jsPDF saved every check box in Download PDF as ticked ("On") with a font glyph drawn far too big for the box, so a program that fills or flattens the form (Acrobat, an e-signature service, pdf-lib) showed every 12A period and item 14 box ticked. Unticked boxes are now saved as Off, and each box has its own look for both states, drawn with lines: an X inside the box when ticked, nothing when not.
- **Typed answers at a set size:** jsPDF left the font and size out of every text field, so each program picked its own - item 20's remarks came out huge, 12A and the 12B overtime line tiny. Every field now carries Helvetica at a size that fits its box (9 point, 7 at the least, smaller only where a date or a figure would otherwise be cut off, as on the Thru line), and the form has its own font list and default.
- **A returned VOE read from a picture:** a filled-in VOE that comes back printed and scanned, or photographed, is read with OCR into the income check, the mini calculator and the comparison with the Income Calculator, as a PDF already was:
  - a page photographed or scanned at a slight angle is turned level before OCR (the angle at which its rows of print are sharpest, within 5 degrees; a level page, or a page on its side, is left alone);
  - check boxes (12A's period, item 14's Yes / No) and the item 26 signature box are looked at for ink on a picture too, in the very picture the words were read from;
  - 12B figures as OCR reads them: a dot for a thousands comma ("56.900.00"), and a first digit read as a sign ("§1,200.00" for 61,200.00) - the column's 12B total decides which digit it was, and nothing is changed when the total does not settle it;
  - the Thru date read when OCR takes "Thru" for "Thry" or a slash for a 1 ("11/2012026"), only where a real month, day and year come out; a date with a three-figure year is no date, and a Thru date that cannot be made out is left out and asked for ("no year-to-date date was read - type it below"), never guessed;
  - items 14 and 15 found when OCR reads "If" as "1f" or splits the label over two lines, item 14's rows from under its number, and a ticked box as "[X]", "xX", "KX" or "BX", "Yes" as "ves" and "No" as "[Ono" - so the hours, the raise and item 19 are no longer taken for military pay when item 14's label is missed;
  - item 26 found when a signature runs through its label ("Signature of Emp..."), so Part IV - who completed it, the date and the signature - is read;
  - a box's rule read as "|" is not part of a value ("Teacher |").
- **VOE request, Form section:** the option reads "Fillable PDF - the employer types Parts II to IV into Download PDF and signs item 26 themselves" (it was three lines and read "type into in"). Footer, left is a two-line box like Footer, right, so the pair lines up and its placeholder shows in full.
- **Form fields in the page's font:** the builder's style for its boxes was written as one font rule that browsers drop ("inherit" is not allowed inside it), so on the Income Calculator pages the boxes showed in Arial and the text boxes in monospace. The font is now set on its own, at no weight over a page's own style: Full Suite and the Loan Suite pages keep exactly the font and size they had; the Income Calculator and its standalone page use the panel's font at 13.5px.
- **Boxes in a row line up:** when one label in a row wraps to two lines, the box beside it used to stretch to fill the height. Each box now keeps its height and sits at the bottom of its label, so the boxes in a row share their top and bottom.
- Loads with doc-builder.js?v=57.50 (mt-build-lazy.js?v=57.50 on the pages that load it, and the inline copy in income-calculator-standalone.html) and doc-center.js?v=57.50 (levelling and inkAt also in the standalone page's inline copy).
- Test: new tests/doc-builder-voe-ocr.browser.js (sample data only) - 24 of 24 pass, on income-calculator.html and on income-calculator-standalone.html: the request filled in from the calculator; Download PDF typed into, ticked, dated, signed and flattened with pdf-lib; a 200 dpi scan and a 150 dpi grey photo turned half a degree, each read with OCR - pay and period, hours, hire date, title, 12B (year to date and both past years, base and overtime), the Thru date (the photo's left out and asked for), item 14's No for overtime, Part IV dated and signed, the income check equal to the Income Calculator's own figure, the comparison with the calculator, a new rate typed into the mini calculator worked out again, and nothing printed on the request. The other suites pass: doc-builder-voe-fill 19/19 (the check boxes saved as Off), doc-builder-voe 39/39, doc-builder-voe-read 43/43, doc-builder-voe-calc 31/31, doc-builder-voe-paystub 27/27, doc-builder-voe-push 48/48, doc-builder-cpa-read 34/34, doc-builder-lines 192/192, doc-builder-signing 272/272; npm test passes.

## 2026-12-09 - Release 57.51 - Drafts and projections are read but say they verify nothing; a projected paystub, a letter's raise and a Form 1005 read right in both readers

- **A document marked as not the employer's own:** an employer letter or VOE marked "DRAFT - FOR EMPLOYER REVIEW / SIGNATURE" or "NOT AN EMPLOYER-ISSUED ORIGINAL", or a projected or mock-up paystub ("NOT AN ACTUAL PAYSTUB"), is still read, but it verifies nothing - and both readers say so, with the first marking printed on it:
  - VOE request (Document Builder): the status says it is marked and verifies nothing; the income check shows "Marked ... - not issued by the employer: this is what it says, not a verification" and never "Supported"; the job's notes start with the marking.
  - Income Calculator, Documents: the card says it is marked and verifies nothing, and it is never applied, even with auto-apply on ("Not applied - the document is marked ..."); apply it yourself only to see what it says.
  - Words that only look like a marking are not taken for one ("Bank Draft", "not a draft", a company name with "Note").
- **A projected paystub printed in two tables (as some payroll services print it):**
  - the year to date comes from the "YTD Hours and Earnings" table - regular, holiday, personal and sick time added up as base pay - not from this period's table; a block printed beside it on the same line (benefits) is left out, and when the pay types do not add up to the table's gross pay it says so; the gross pay shown for reference is the table's;
  - a pay rate printed with its period ("Pay Rate: $80,000.00 Annual") is the rate and its basis - not the hours, and not a figure on the address line;
  - the employer is not the banner over it ("PROJECTED PAYSTUB MOCKUP"), and its address is read past "DBA:" and other label lines, without the pay rate or check date printed beside it;
  - the employee is the name above the address, not "Estimated Net Pay" or "Employee ID" printed beside it; the job title comes from "Business Title";
  - a check date after today is flagged: it has not been paid yet.
- **An employer letter's raise:** the employment status, the salary before the raise and the day the raise took effect go to the job's notes; a raise that took effect within 60 days before the letter is dated, or after it, is flagged (a paystub at the new rate shows it is being paid). The income check says "from the letter" for a letter.
- **Income Calculator, Documents - a Form 1005 read by its boxes:** a VOE with a text layer is read the way the VOE request reads it, each answer from its own box, so item numbers and other figures on the form are no longer taken for pay. The card says "Form 1005 read by its boxes" and adds what to look at (a raise after the year-to-date date, a blank signature box, no date). Read as plain text, an amount counts as pay only when it is written as money, and item 15's hours only as a number of their own.
- The same in the Loan Suite pages' Documents reader (assets/js/06-docs-...js, which hands the reading to income-reader.js).
- Loads with doc-builder.js?v=57.51 (mt-build-lazy.js?v=57.51 on the pages that load it, and the inline copy in income-calculator-standalone.html - both now pass readVoe on), income-reader.js?v=57.51 (with docMark) and 06-docs-...js?v=57.51 on the Loan Suite pages.
- Test (sample data only): tests/doc-builder-voe-paystub.browser.js adds a projected paystub in two tables - the employer and its address past the banner and the pay rate beside it, the employee above the words printed beside the name, the yearly rate, the year to date from the YTD table, the period end, the title, the marking, the check date still to come, nothing printed - and, on pages with the Income Calculator's Documents reader, its read there (the YTD table and its gross pay, the rate), marked and not applied with auto-apply on: 36 of 36 pass on income-calculator.html, income-calculator-standalone.html, full-suite.html and loan-suite-documents-ocr.html. tests/doc-builder-voe-calc.browser.js adds a draft letter with a raise 14 days before its date (37 of 37); tests/doc-builder-voe-fill.browser.js adds the calculator's Documents reader on a returned Form 1005, typed and flattened (23 of 23 on both calculator pages). Still passing: voe-push 48, voe-ocr 24 (both calculator pages), voe-read 43, voe 39, cpa-read 34, signing 272, lines 192; npm test passes, with the OCR slam and the income battle unchanged (99.2% and 98.9% of figures right).

## 2026-12-09 - Release 57.52 - Bank statement income calculator: each statement's NSF count, deposits and excluded deposits, the 1003 comparison, errors, and a worksheet to print

- **Income Calculator, Other Income > Non-QM > Bank statement is now a bank statement income calculator:**
  - the borrower or business name, the bank and the account's last 4 digits; the number of statements (12 or 24), the review type and qualification method, the expense ratio and the business ownership;
  - each period (Oct 2026, October-26, 10/2026): the NSF count, the total deposits, and the excluded large, other (transfers between accounts, loan proceeds, refunds) and additional deposits - several amounts in one cell ("1,200 + 350") - giving the total eligible deposits; a totals row under them;
  - the average monthly eligible deposits, less the expense ratio, times ownership: the income from bank statements. With the monthly income from the initial 1003, qualifying income is the lower of the two, and the card says which and by how much;
  - errors on each period: exclusions over the deposits, the same period twice, a period with no deposits (the average still divides by every statement); a missing month is named;
  - the NSF / overdraft items, the large-deposit line (half the average monthly deposits) and the trend (the last 6 or 12 months against the ones before - information only);
  - underwriter comments, and the program notes.
- **Print calculator:** the calculator as a landscape worksheet - the header blocks, every period with its errors, the totals and the average, the checks, the comments and the notes - to print or save as a PDF; 12 and 24 statements each fit on one page.
- **Uploaded statements** also fill each period's NSF / overdraft items (fee and returned-item lines with an amount - not totals, year-to-date or fee-policy text), and the bank and the account's last 4 digits when those are empty. The Documents reader sends the same to the calculator.
- The Income Report's bank statement page lists the excluded large, other and additional deposits, the income from bank statements, the 1003 figure and the NSF items.
- A file saved before 57.52 opens as it was (its months have no period until one is typed).
- Deploy: the upload and the deploy run as separate jobs, so an upload GitHub registers late cannot stop a release (released on its own, before 57.52).
- Loads with income-extras.js?v=57.52 (and the inline copy in income-calculator-standalone.html) and doc-center.js?v=57.52.
- Test (sample data only): tests/income-bank-statement.browser.js - twelve statements typed into the table, the totals, the average and the income; the 1003 both ways; each error and the missing month; a personal account, ownership and 24 statements; the comments, the worksheet and Print calculator; the Income Report page; two uploaded statements and the Documents reader (NSF items, transfers in, the bank and the last 4); a file saved before 57.52.

## 2026-12-09 - Release 57.53 - Bank statement income: the fixed expense factor table by business type and head count, co-mingled accounts, and an income worksheet to export

- **The fixed expense factor table** in the bank statement income calculator: choose the business type (service, product, or real estate investor / flipper / developer) and the number of full-time employees or contractors (0-1, 2-10, 10+), and the expense ratio comes from the table - service 30 / 50 / 60%, product 40 / 60 / 70%, real estate 70 / 75 / 80%. Left unchosen, the ratio is typed in as before.
  - The table is on the card with the income from bank statements at every factor, so the cost of a different business type or head count is plain (on $8,333.33 of average deposits: $5,833.33 at 30%, $3,333.33 at 60%). Choose a cell to use it.
  - The expense check names the factor and the cell; the Income Report and the worksheets say the factor came from the table.
- **Co-mingled account** (business and personal) as a review type: the table applies, with a note to put personal deposits in Excluded other deposits.
- **Self-employed** (less than 1 year / 1 year or more) and the ownership are checked: under 1 year or under 25% ownership is flagged.
- **Export worksheet:** an income worksheet in the sections of a lender's request form - prepared by, applicant information, income analysis (statements, account type, business type and head count ticked, the factor table with the chosen cell and the calculation down to qualifying income, the flags), documents in the file, exception request and comments - on a portrait page, then the month-by-month calculator on a landscape page. Print it or save it as a PDF. Who prepared it is remembered for the next file. Print calculator still prints the calculator alone.
- **A direct link to the calculator:** income-calculator.html#bank opens Other Income with the bank statement calculator, adding it to the file if it is not there yet; #tab=nqm (and the other #tab= links from Search) now open their tab instead of falling back to W-2. A jump to a card stops below the sticky top bar.
- A file saved before 57.53 keeps its typed expense ratio.
- Loads with income-extras.js?v=57.53 and release56-income.js?v=57.53 (and the inline copies in income-calculator-standalone.html).
- Test (sample data only): tests/income-bank-statement.browser.js adds the table (service 0-1, a cell chosen, product 2-10), co-mingled, CPA and personal accounts, the ownership and self-employment flags, the worksheet details, the income worksheet's sections, ticked boxes, chosen cell and calculation, Export worksheet, the Income Report line and an older file - 64 checks.

## 2026-12-09 - Release 57.54 - Loan Suite pages open on their own screen and move less; typing in the Taxes & escrow card works; Guidelines loads its model with the first question

- **Each Loan Suite page opens on its own screen:** the engine used to draw the screen used last (or Quote) and the page switched to its own screen about a second later, so the whole page was drawn twice and jumped. The engine now reads the page it is on (window.LOS_EMBED.page) and starts there: Closing Costs, Escrow, Qualify, Summary, Setup, Scenarios, Max Mortgage, Rental, Advanced, Renovation, Quote, and Credit (on Qualify). The start-up router (it adds ?app=suite to the address) also sent every page to Quote first; it now leaves the page's own screen. Nothing else changes: the screen is saved as before. Measured against 57.53 in a fresh browser on a 4x slowed CPU (median of three loads each), layout shift while the page loads: Closing Costs 2.47 to 1.06, Escrow 2.00 to 0.94, Summary 1.90 to 1.21, Qualify 2.15 to 1.66, Setup 1.78 to 1.56, Advanced 1.37 to 0.91; the load event comes about 0.7 s sooner on Escrow, Summary and Qualify and about the same on the others. Other cards still arrive while the page settles, so the pages move less but do not yet hold completely still.
- **Typing in the Taxes & escrow card works:** on the Escrow and Closing Costs screens the Taxes & escrow card was deleted and built again every 1.2 to 1.8 seconds, so a number typed in it (payment reserve months, escrow cushion months) was thrown away within half a second: the field lost focus and went back to the saved value. The card is now updated in place, and while one of its fields has focus only the figures change. The amortization card on the Summary screen was rebuilt the same way and is now updated in place too.
- **The aggregate escrow card no longer blinks:** when the Taxes & escrow card above it was rebuilt, the aggregate escrow analysis card came back up to two seconds later, moving everything below it. The same card is put back before the browser draws the page again.
- **Guidelines loads its language model with the first question:** the MiniLM model and its runtime (about 16 MB, and about a second of work on a phone) loaded on every visit, a few seconds after the page opened, even when nobody searched. They now load when the first question is asked (typed, a most-asked question or a topic); the meaning search built from the guides (loaded as before) answers until the model is ready, and the results refresh when it is. Turning the model on in Settings still loads it at once. tools/guidelines-sync.mjs makes the same edit, so a rebuild from the Guideline Lookup app keeps it.
- **Page dock:** it no longer reads the scroll position while it mounts, which made the browser lay out the whole page early (about 12 ms on a desktop, 50 ms on a throttled phone, on every page with the dock).
- **Income Calculator fonts:** the connection to the font server opens while the font stylesheet is still on its way (the Loan Suite pages already did this), so the page's fonts arrive one round trip sooner and the text swaps from the fallback font earlier.
- Loads with 20-createbinding-this-this-createbindin.js?v=57.54 (engine, built from src/state/store.ts by tools/engine/install.mjs), 22-if-window-los-scheduler-var-e-window.js?v=57.54 (also in tools/source/full-suite.html), mt-dates.js?v=57.54 and workflow-ui.js?v=57.54; the Quote preview (assets/v57/quote.js) is rebuilt with the same store; income-calculator-standalone.html carries the same changes inline.
- Tests: tests/loan-suite-start.browser.js opens every page with an engine screen in a window of its own, each right after a page on another screen, and checks the screen the engine starts on, the screen once settled and the saved scenarios (49 checks; the layout shift is recorded). tests/loan-suite-cards.browser.js types in the Taxes & escrow card (Escrow page) and checks the field keeps focus and what was typed, that the value is saved and the card's figures follow, and that the Summary amortization card stays the same element and follows a rate change (12 checks). tests/guidelines-model.browser.js checks that nothing of the model is requested while Guidelines sits idle and that a most-asked question starts it - 6 checks.

## 2026-12-09 - Release 57.55 - Pay statement: an earnings statement layout that is always a draft, and "Drop a pay stub" reads statements with a year-to-date table

- **Earnings statement layout** (Document Builder, Pay statement, Style): the employer and the employee side by side (check number, check date and pay period; employee ID, department, location, pay rate and business title), the net pay, and two columns of tables: Current Hours and Earnings (the period's dates on each row), Tax Withholding (the W-4 and state settings), YTD Hours and Earnings, Company-Paid Benefits (taxable and non-taxable), Taxes and Deductions (taxes, before-tax and after-tax deductions and net pay, this period and the year), Time Off (start, earned, taken and adjustment; the end balance is worked out) and Direct Deposit (the account type, and the account shown by its last 4 digits). The figures are the Pay statement's own calculation, as in the other three layouts. New fields for this layout: location, business title, deposit account type, company-paid benefits (printed only - not added to the pay, the taxes or the deductions) and time off plans.
- **Always a draft:** "DRAFT EARNINGS STATEMENT" and "DRAFT - NOT EMPLOYER-ISSUED" at the top, a DRAFT watermark across the middle of the page, and a footer line saying it was prepared for review, is not issued by the employer or its payroll provider, and is not proof of income or employment. The layout has no setting to turn them off. The watermark is a picture, so the preview, Print, the PDF and the picture PDF all carry it. No payroll provider's name, logo, address or phone number is printed; the employer's own logo can be added as on the other layouts. The other three layouts are unchanged.
- **"Drop a pay stub" reads statements with a year-to-date table:** the Pay statement's reader now reads each word with its place on the page, so a statement that prints this period and the year to date as two tables beside the taxes is read table by table: this period's rows with the period's dates after the description (rate, hours and amount; overtime and its multiplier), the year to date from its own table, a rate printed with its period ("Pay Rate: $80,000.00 Annual" is a salary, not an hourly rate of $80,000), the employer's and the employee's addresses, the employee ID, the job title, department and location, and the pay frequency from the period's length. What the one-line reader misses comes from the Income Calculator's reader, the one the VOE request uses. A stub marked as not the employer's own ("NOT EMPLOYER-ISSUED", "NOT AN ACTUAL PAYSTUB", a projected paystub) is read, and the status says it verifies nothing.
- **VOE request reader:** when the employer's and the employee's blocks are printed side by side, the employee's name is no longer taken into the employer's address, and the employer's street line is no longer read as the employee's.
- Loads with doc-builder.js?v=57.55 (mt-build-lazy.js?v=57.55 on every page that opens the Document Builder; income-calculator-standalone.html carries the same inline).
- Tests: tests/doc-builder-pay-statement.browser.js builds a salaried and an hourly statement with sample data - every section and figure against the builder's calculation, the draft wording and the watermark in the preview and in the saved PDF, the other layouts without it, the footer naming only the employer, one page - then drops each saved PDF on "Drop a pay stub" and checks what is read back (33 checks).

## 2026-12-09 - Release 57.56 - Earnings statement: DBA, Units and Plan Year columns, more deposit accounts, and taxes and totals typed from a stub

- **DBA:** a "Doing business as" line prints under the employer's name.
- **Units column:** each "Other earnings" line has a Units box (pieces, shifts, miles). When any line has units, both earnings tables get a Units column - this period's units, and for the year this period's units times the pay period number (blank when the year to date is typed in).
- **Plan Year column:** the before-tax deductions (401(k), medical, HSA, FSA) each take a plan year to date, for a plan year that does not start in January. When any is typed, the Taxes and Deductions table gets a Plan Year column between Current and Year-to-Date, with its total on the before-tax total line.
- **More deposit accounts:** any number of extra accounts (checking or savings, the last 4 digits and an amount). Each gets its amount; the direct deposit account gets the rest of the net pay, and the Direct Deposit table's total is the net pay. When the extra accounts add up to more than the net pay, the form says by how much and the direct deposit account gets nothing.
- **Typed in from a stub:**
  - **Taxes:** Withholding has "Tax amounts - Work them out from these settings / Enter them (from a real stub)". The first switch to typed taxes starts from the worked-out ones, so they are edited rather than typed from nothing; lines can be added and removed, the net pay follows, a blank year to date is this period times the pay period number, and the worksheet note says the taxes are as entered.
  - **Federal taxable gross** (this period and for the year) and **net pay for the year** are printed as typed when filled in; blank, they are worked out. Nothing else is worked out from them.
  - **Time off:** an End box; a typed end balance is printed as typed, otherwise it is start + earned - taken + adjustment.
- All of this is on the earnings statement layout only, which always carries the DRAFT watermark and draft wording; the other three layouts stay as worked out and are unchanged.
- **Pay stub reader:** a line that starts across the page (a block printed beside another) is no longer read as part of the employer's address - with a DBA line under the employer's name, the employee's street printed beside it was taken as the employer's. The Pay statement's "Drop a pay stub" and the VOE request's paystub reader both use it.
- Loads with doc-builder.js?v=57.56 (mt-build-lazy.js?v=57.56 on every page that opens the Document Builder; income-calculator-standalone.html carries the same inline).
- Tests: tests/doc-builder-pay-statement.browser.js adds 13 checks (46 in all): the new fields in the form, the DBA line, the Units and Plan Year columns and their figures, the extra deposit account and the over-allocation warning, a typed end balance, typed taxes switched on in the form (starting from the worked-out ones, the net pay following), the other layouts unchanged, typed totals, one page with all of it, and a statement with a DBA line read back with the employer's own address.

## 2026-12-09 - Release 57.57 - VOE request: a lender income worksheet page for the loan file

- **Document Builder, VOE request - Lender income worksheet:** a third choice in the Layout box, beside the Form 1005 layout and the cover letter. It prints the income check's figures on a page of their own, one page per form: the borrower, employer and loan number; each job's position, pay, base pay a month, hire date, year to date through, months in the year to date, type of income and method; each year's gross earnings by type with the totals; the YTD, YTD + prior year and YTD + 2 prior years averages with the method used and the amount a month for each type; the qualifying income (the Income Calculator's own math), the income the loan uses and whether it is supported; the debt-to-income when the housing payment and debts are known; the job's notes; and a line for who prepared it and the date.
- The worksheet is the lender's own page: it says it is not a verification of employment and not part of Form 1005, and it has no fillable fields. The request itself is unchanged - Part I filled in, Parts II to IV blank for the employer - and nothing from the worksheet is printed on it. Email the employer will not go out while the worksheet is showing, and a worksheet PDF is named "Lender income worksheet".
- The page follows the mini calculator as you type in it.
- Loads with doc-builder.js?v=57.57 (mt-build-lazy.js?v=57.57 on every page that opens the Document Builder; income-calculator-standalone.html carries the same inline).
- Tests: tests/doc-builder-voe-worksheet.browser.js, 23 checks, sample data only.
