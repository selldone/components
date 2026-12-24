# Basket items in Order Processing

One row and one opened panel for every order type: Physical, Virtual, File, Service, Subscription, POS, Hyper, the vendor's own order and a supplier's dropshipping order. `BOrderCart.vue` uses them in its processing mode; role panels and older views keep their own slots.

| File | What it shows |
| --- | --- |
| `BOrderCartItemHeading.vue` | Title, copyable SKU and MPN (the product ID when both are missing), variant, and what is special about the item |
| `BOrderCartItemPanel.vue` | The opened row: product links, the customer's choices, price, sourcing, packing and returns |
| `BOrderCartItemBlock`, `Facts`, `Answers`, `Code` | Building blocks of the panel |
| `BOrderCartItemBooking`, `Size`, `Delivery`, `Receipt` | Service time, custom size, codes of a virtual product, and how the line total was made |
| `basket-item.ts` | The rules behind them, without Vue |

## Rules

- A block appears only when the item has its data. A plain product stays short.
- `view` decides what the reader may see: `shop` sees customer prices, `vendor` sees only the vendor price and gets no download link for customer files, `supplier` sees no price.
- Product links are text links in a new tab. A vendor goes to the product in the vendor panel.
- An order keeps the answers of a pricing form, not the form itself. The effect of each answer is shown only while the form is older than the order; otherwise a notice says that the form has changed.
- Codes of virtual products are masked until someone asks for them. Every ordered unit has a row, so missing codes are visible.
- `item.price` is the unit price after the product discount and after the form. Receipt rows must add up to the recorded line total.
- Copy lives in `process_center.modern.basket_*` of the `dashboard` catalog.

## Tests

`node --test basket-item.test.mjs` mounts the row and the panel with the real English and Persian copy. `../BOrderCart.role-compact.test.mjs` covers the table around them.
