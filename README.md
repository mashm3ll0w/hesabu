# Hesabu: everyday calculators for Kenya

A fast, mobile-first static site of everyday money calculators for Kenya. Plain HTML, CSS and JavaScript, with no build step and no dependencies. Everything runs in the browser.

| Calculator | Page |
|---|---|
| PAYE & net salary (with pay-rise, contributions and loan-limit tools) | `paye-calculator.html` |
| NSSF Tier I & II | `nssf-calculator.html` |
| SHIF | `shif-calculator.html` |
| VAT (add/remove, withholding, payable) | `vat-calculator.html` |
| 52-week savings challenge, including the monthly-salary plan | `52-week-savings-calculator.html` |
| M-PESA charges and Ziidi interest | `mpesa-calculator.html` |
| Mobile loans: M-Shwari, KCB M-PESA, Timiza, Tala | `mshwari-calculator.html` |
| Car loan and affordability | `car-loan-calculator.html` |
| KPLC prepaid tokens | `kenya-power-tokens-calculator.html` |
| KPLC postpaid bill | `kenya-power-bill-calculator.html` |
| Nairobi Expressway tolls | `nairobiexpressway-calculator.html` |

## Run locally

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository.
2. Go to **Settings → Pages**, set **Source: Deploy from a branch**, then choose branch `main` and folder `/ (root)`.
3. The site goes live at `https://<user>.github.io/<repo>/` within a minute or two.

All links are relative, so the site works from a project subpath or a custom domain.

## Project layout

```
index.html                  home page (cards are generated from the registry in core.js)
*-calculator.html           one page per calculator
assets/css/site.css         the whole design system (light and dark)
assets/js/core.js           header, menu, footer, tabs, inputs, share, mobile result bar
assets/js/calc/*.js         one file of logic per calculator
assets/js/data/kplc.js      KPLC tariffs and appliance list
```

## Updating rates

Rates live at the top of each calculator file:

- **PAYE bands, NSSF, SHIF, Housing Levy:** `assets/js/calc/paye.js` (`CFG`), plus `nssf.js` and `shif.js`
- **M-PESA tariff:** `assets/js/calc/mpesa.js` (`SEND`, `AGENT`, `ATM`)
- **Mobile loan fees:** `assets/js/calc/loans.js` (`LENDERS`)
- **KPLC tariffs:** `assets/js/data/kplc.js`. When EPRA gazettes a new month, add three rows (`lifeline`, `ordinary1`, `ordinary2`)
- **Expressway fares:** `assets/js/calc/expressway.js` (`FARES`)

To add a calculator, create the page, add its logic file, and add an entry to `CALCS` in `assets/js/core.js`. It then appears on the home page, in the menu and in the footer.

Results are estimates for planning only.

## Releasing changes (cache busting)

GitHub Pages lets browsers cache files for about 10 minutes, so a visitor can get a new page with an old script. Every CSS and JS link carries a `?v=` version. After changing any CSS or JS, bump it on every page before you push:

```sh
V=$(date +%Y%m%d%H%M); for f in *.html; do sed -i '' -E "s#(href|src)=\"(assets/(css|js)/[^\"?]+\.(css|js))(\?v=[0-9]+)?\"#\1=\"\2?v=$V\"#g" "$f"; done
```

(On Linux, use `sed -i` instead of `sed -i ''`.)
