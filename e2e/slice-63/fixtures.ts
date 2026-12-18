// Slice 63 uses slice 0's fixture: the e2e data file is reseeded before every test (the plain seed: "Retail Co – DWH",
// whose Customer.customer_number and Sales Order.order_number are mapped from BK columns and are no business keys, D-S4 a).

export { expect, test, type Page } from "../slice-00/fixtures";
