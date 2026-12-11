# Shop frontend

React + Vite, plain CSS, right-to-left, Persian. Built for a desktop browser (no phone layout).

## Run

1. Start your backend (https://localhost:7140).
2. In this folder:

       npm install
       npm run dev

3. Open http://localhost:5173

`npm install` must be run again whenever package.json changes (it did in batch 5: the Persian-digit font and the Jalali date picker were added).

If the browser blocks calls to https://localhost:7140, trust the .NET dev certificate once:

    dotnet dev-certs https --trust

The backend address is in `.env` (VITE_API_URL).

## Notes

- Colors: page background #FEE7DC, every button #E45989 with black text (see src/styles.css).
- All digits are shown as Persian digits (font "Vazirmatn FD"). Number boxes accept Persian or English digits.
- Dates are shown in the Jalali calendar, Tehran time.
- Page sizes: 10, 25, 50 (the sizes the backend supports).
- Order statuses: Pending, Paid, Delivered, Cancelled. "Delivered" = handed to the post, with a 20-digit tracking number.
