# Commercial operations

The seven checkout URLs are fixed, unique Revolut Payment Links; a form receipt is not a payment confirmation. Match the checkout email to the submitted order reference and verify the actual amount in Revolut before fulfilling. No webhook or automatic activation exists. Review Formspree's spam inbox as well as email notifications. If checkout or delivery is not verified, keep the rollout on a review branch.

## Featured campaigns

The homepage Featured section is now directly after the hero. Existing cards are editorial selections, not paid placements. For a booked campaign, replace eligible slots in both homepages, explicitly label every paid card **Sponsored / Werbung**, and add the labelled placement to the relevant category. Maximum four paid placements at a time; track start and end date from actual publication and remove the sponsored placement at expiry. Keep internal links followable; use rel=sponsored for vendor links on paid placements/profiles. Free profile links are statically qualified with nofollow at Cloudflare build time, preserving any sponsored token. Review availability and return the full fee if the package cannot be fulfilled.

## Launch checklist

- Completed: all seven live checkout headings and product names match the advertised EUR amounts (15 December 2026); no payments were made. The custom field is labelled sellbetterai.com; customers are instructed to enter their order reference there. Verify the reference is retained in merchant records before processing orders.
- Confirm Formspree submission delivery, including spam classification, and test the form with a controlled mock success/error response.
- Owner reviews public business identity, invoicing, refunds/cancellation and other applicable legal disclosures before activating paid sales.
- Verify both homepages, mobile menu, two Advertise pages and two Submit pages, 270 canonical sitemap URLs and link attributes.
