# Retraction Check (نام موقت)

When the paper you are reading has a retraction-type notice on record, a red bar appears at the top of the page. Otherwise it stays silent.
وقتی برای مقاله‌ای که می‌خوانی اعلامیه‌ی پس‌گرفتن ثبت شده باشد، یک نوار هشدار بالای صفحه می‌آید؛ در غیر این صورت ساکت است.

## Install (test)
1. Unzip. 2. Open `chrome://extensions`, turn on Developer mode. 3. "Load unpacked" and pick the `retraction-check` folder.
4. Open a paper page (it must declare its DOI in metadata) or click the toolbar icon and type a DOI.

## How it works
- The content script reads **only** the DOI from the page metadata (`citation_doi`, `dc.identifier`, `prism.doi` …). It does not read page text.
- Only the DOI is sent, to `api.crossref.org`. Results are cached for 12 hours on your device.
- It asks Crossref for notices that point at that DOI (and for the record's own update fields). Crossref's records include Retraction Watch data.
- Flagged types: retraction, withdrawal, removal, expression of concern. Corrections are not flagged.

## What the result means
- **Flagged**: a notice is on record. Read the notice before citing.
- **Nothing found**: only means no such notice was found in Crossref's records. It does **not** prove the paper is unaffected; the database is incomplete and new notices can lag.
- **Could not check**: network or Crossref error. Not a result.
- Pages without a DOI in their metadata are not checked.

## Data and credit
Crossref metadata (https://www.crossref.org), including the Retraction Watch database. Not affiliated with or endorsed by Crossref or Retraction Watch. Before publishing, re-read their current terms and keep the credit.

## سازنده و پشتیبانی
ساخته و توسعه‌یافته توسط Dr. Fzarei، با حمایت مرکز پژوهش و سبک زندگی دانشگاه تربیت مدرس.
تماس: [f.zarei@modares.ac.ir](mailto:f.zarei@modares.ac.ir)
