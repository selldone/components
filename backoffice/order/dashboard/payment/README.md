# Order payment progress

The modern order dashboard shows recorded payments, applied credits, amounts still due, and refunds. The receipt amount requires a successful transaction with a recorded payment time, or the order's confirmed split-payment snapshot. The ledger footer shows the payable order price and the gross recorded payment before refunds. An already-applied wallet debit is shown separately from that payment total.

Service orders use issued bills and any separate checkout payment. Recurring orders show the latest bill and keep the renewal estimate separate. The bar uses a known total in one currency. A shortfall against otherwise complete recorded amounts appears as a neutral difference. Gift-card and wallet credits share a striped green segment. Different currencies, incomplete bill or refund history, and recorded amounts above the total keep the underlying records visible with a neutral bar.

Refunds use the merchant payment detail's normalized refund records. Confirmed refunds are shown separately from pending refunds and do not increase the collectible balance. Credit notes remain separate accounting documents.
