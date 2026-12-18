# Feature Specification: FastBite Online Ordering Website

**Feature Branch**: `001-fast-food-ordering`  
**Created**: 2026-12-17  
**Status**: Draft  
**Input**: User description: "Fast Food Restaurant Ordering Website — high-converting, mobile-first online ordering site for a single-branch fast food restaurant (FastBite placeholder): browse menu, customize items, cart with promo codes, guest checkout with Delivery/Pickup and Cash on Delivery, order status tracking, and a basic admin dashboard for orders, menu availability, delivery areas, and store open/close."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse Menu and Discover Items (Priority: P1)

A customer lands on the home page, sees the featured top deal and category shortcuts, then moves to the
menu where they browse items by category via sticky tabs and search for a specific item by name.

**Why this priority**: Nothing can be ordered until customers can find food. This is the entry point
for every other journey and delivers standalone value as a browsable menu.

**Independent Test**: Open the home page and menu page, switch categories, run a search, and confirm
items display with image, description, price, and availability.

**Acceptance Scenarios**:

1. **Given** the home page is loaded, **When** the customer views the hero, **Then** the top deal is
   shown with a working "Order Now" call to action leading to the menu.
2. **Given** the customer is on the menu page, **When** they select the "Burgers" category tab,
   **Then** only burger items are listed and the category bar remains visible while scrolling.
3. **Given** the customer types a partial item name in the search bar, **When** results update,
   **Then** matching items are shown and a clear "no results" message with a reset action appears when
   nothing matches.
4. **Given** a category has no items, **When** the customer opens it, **Then** an empty-state message
   is displayed instead of a blank area.
5. **Given** an item is marked out of stock, **When** the customer views the menu, **Then** the item
   is labeled "Out of Stock" and cannot be added to the cart.

---

### User Story 2 - Customize and Add an Item to Cart (Priority: P1)

A customer opens an item's customization modal, picks required options (size, spice/flavor, add-ons),
optionally adds special instructions, sees the price update live, and adds the configured item to the
cart.

**Why this priority**: Item customization and accurate dynamic pricing are core to a fast food ordering
experience and directly affect order accuracy and customer trust.

**Independent Test**: Open a customizable item, select options, confirm the displayed price matches
the configured option adjustments, add to cart, and verify the cart line reflects the chosen options
and quantity.

**Acceptance Scenarios**:

1. **Given** a customizable item, **When** the customer opens it, **Then** a modal/drawer shows all
   option groups with their labels and price adjustments.
2. **Given** a required option group (for example "Size"), **When** no option is selected, **Then**
   "Add to Cart" is disabled and the missing selection is indicated.
3. **Given** a size option adds 150 and two add-ons add 50 each on a 500 base item, **When** options
   are selected, **Then** the displayed item total for quantity 1 is 750 and recalculates immediately
   when quantity or options change.
4. **Given** an "Add-ons" group allows multiple selections, **When** the customer selects two add-ons,
   **Then** both remain selected; a single-select group replaces the previous choice instead.
5. **Given** the customer enters special instructions, **When** they add the item to the cart,
   **Then** the instructions are saved on the cart line and shown in the order summary.
6. **Given** the customization modal is open, **When** the customer presses Escape or activates the
   close control, **Then** the modal closes and keyboard focus returns to the item's trigger button.

---

### User Story 3 - Manage Cart with Live Totals and Promo Codes (Priority: P1)

A customer reviews their cart, adjusts quantities, removes items, applies a promo code, and sees the
subtotal, delivery fee, discount, and grand total update immediately. Cart contents survive a page
refresh.

**Why this priority**: An accurate, persistent cart is the bridge between browsing and paying; losing
a cart or showing wrong totals causes abandonment and disputes.

**Independent Test**: Add multiple configured items, change quantities, remove an item, apply valid
and invalid promo codes, refresh the page, and confirm totals and contents remain correct.

**Acceptance Scenarios**:

1. **Given** items in the cart, **When** the customer refreshes or reopens the site on the same
   device, **Then** the cart contents and their options are preserved.
2. **Given** a cart line with quantity 2, **When** the customer increases quantity to 3, **Then** the
   line total, subtotal, and grand total recalculate immediately.
3. **Given** two configurations of the same item in the cart, **When** the customer adds a third
   identical configuration, **Then** it merges into the existing line; a configuration with different
   options remains a separate line.
4. **Given** the customer enters a valid promo code, **When** they apply it, **Then** the discount is
   shown separately and the grand total decreases; the discount never exceeds the subtotal.
5. **Given** the customer enters an unknown, expired, or ineligible promo code, **When** they apply
   it, **Then** a clear inline message explains why it was rejected and totals remain unchanged.
6. **Given** the cart is empty, **When** the customer visits the cart/checkout, **Then** an empty
   state with a link back to the menu is shown.
7. **Given** an item in the cart becomes out of stock, **When** the cart is viewed, **Then** the line
   is flagged unavailable, excluded from the total, and must be removed before checkout can proceed.

---

### User Story 4 - Guest Checkout with Delivery or Pickup (Priority: P1)

A customer checks out without creating an account, chooses Delivery or Self-Pickup, selects a delivery
area (if delivery), enters name, phone number, and address, and places a Cash on Delivery order.

**Why this priority**: This is the conversion step — the primary business outcome. It must be
frictionless and resilient to invalid input and closed-store state.

**Independent Test**: From a populated cart, complete checkout for both delivery and pickup, verify
validation, delivery-fee calculation, store-closed blocking, and resulting order creation.

**Acceptance Scenarios**:

1. **Given** the customer selects "Delivery", **When** they choose a delivery area from the active
   list, **Then** the delivery fee for that area is added to the grand total.
2. **Given** the customer selects "Self-Pickup", **When** the form updates, **Then** the address and
   area fields are hidden/not required and the delivery fee is zero.
3. **Given** the customer submits with a blank name, a non-numeric phone, a phone shorter than 10
   digits, or no address for delivery, **When** validation runs, **Then** field-level errors appear,
   the order is not placed, and entered values are preserved.
4. **Given** the store is marked "Closed", **When** the customer is on any public page, **Then** a
   closed-store banner is shown and the "Place Order" button is disabled.
5. **Given** a valid order, **When** the customer places it, **Then** the order is saved with status
   "Received", a unique readable order number is generated, the cart is cleared, and the customer is
   taken to the order confirmation page.
6. **Given** the order request fails, **When** the error is shown, **Then** the customer sees a clear
   message, their cart and form inputs are retained, and they can retry.

---

### User Story 5 - View Order Confirmation and Track Status (Priority: P1)

A customer lands on their order confirmation/status page and sees the order number, item summary,
total, estimated time, and a visual 4-step status bar that updates as the restaurant progresses the
order.

**Why this priority**: Customers need confirmation that their order was received and visibility into
preparation/delivery; this closes the ordering loop.

**Independent Test**: Place an order, open `/order/[id]`, change the status from the admin dashboard,
and confirm the displayed status progress updates.

**Acceptance Scenarios**:

1. **Given** a newly placed order, **When** the confirmation page loads, **Then** it shows the order
   number, ordered items with options and instructions, totals, order type, delivery address/area if
   delivery, estimated time, and status "Received".
2. **Given** an order in "Preparing", **When** the customer refreshes the page, **Then** the status bar
   highlights the "Preparing" step.
3. **Given** the order status is changed by admin, **When** the customer keeps the status page open,
   **Then** the updated status appears without manual refresh within 30 seconds.
4. **Given** the order type is Self-Pickup, **When** the status progresses, **Then** the third step is
   displayed as "Ready for Pickup" instead of "Out for Delivery".
5. **Given** an order is cancelled, **When** the customer views the status page, **Then** a cancelled
   state is shown prominently and no further progress steps are active.
6. **Given** an order identifier that does not exist, **When** the customer visits `/order/[id]`,
   **Then** a friendly "order not found" page with a link back to the menu is shown.

---

### User Story 6 - Admin Manages Live Orders (Priority: P2)

A restaurant admin signs in, sees incoming orders appear in real time with a notification alert, views
full order details, and advances each order through its statuses or cancels it.

**Why this priority**: Without order management the kitchen cannot fulfill orders. It is required for
the business to operate, but depends on customers being able to place orders (P1).

**Independent Test**: Sign in as admin, place a customer order in another session, confirm the order
appears in Live Orders with an alert, and update its status.

**Acceptance Scenarios**:

1. **Given** an unauthenticated visitor, **When** they navigate to `/admin`, **Then** they are
   redirected to the admin sign-in page and no admin content is shown.
2. **Given** a signed-in admin, **When** a new order is placed, **Then** it appears at the top of the
   Live Orders list without manual refresh and a visible notification alert is triggered.
3. **Given** an order in "Received", **When** the admin moves it to "Preparing", **Then** the new
   status is saved and visible to the customer.
4. **Given** an order in "Delivered" or "Cancelled", **When** the admin views it, **Then** no further
   status transitions are offered.
5. **Given** the admin attempts to cancel an order, **When** an order is in "Received" or "Preparing",
   **Then** it can be cancelled; once "Out for Delivery" or "Delivered", cancel is not offered.
6. **Given** there are no orders, **When** the admin opens Live Orders, **Then** a clear empty state is
   shown.

---

### User Story 7 - Admin Manages Menu and Availability (Priority: P2)

An admin adds and edits menu items, updates prices, configures option groups, and toggles items between
"in stock" and "out of stock".

**Why this priority**: Menu accuracy and availability directly control what customers can order and are
needed before launch and daily thereafter.

**Independent Test**: As admin, create and edit an item, configure an option group, toggle it out of
stock, and confirm the customer-facing menu reflects each change.

**Acceptance Scenarios**:

1. **Given** a signed-in admin on the Menu Items tab, **When** they add an item with name,
   description, category, base price, image, and availability, **Then** it appears on the customer
   menu.
2. **Given** an existing item, **When** the admin changes its price, **Then** the customer-facing
   price updates.
3. **Given** an item, **When** the admin toggles it to "Out of Stock", **Then** customers see it as
   unavailable and cannot add it to the cart.
4. **Given** an item with option groups, **When** the admin marks a group as required, **Then**
   customers cannot add the item without choosing an option from that group.
5. **Given** an admin submits invalid item data (missing name, negative price, unknown category),
   **When** they save, **Then** validation errors are shown and nothing is saved.
6. **Given** an item referenced by past orders, **When** the admin removes it from the menu, **Then**
   it is deactivated rather than deleted and historical orders remain intact.

---

### User Story 8 - Admin Controls Store Status and Delivery Areas (Priority: P2)

An admin toggles the store between "Open" and "Closed" and configures delivery areas with their fees.

**Why this priority**: The store must be able to stop accepting orders after hours and must keep
delivery fees accurate; both are operational necessities.

**Independent Test**: Toggle the store closed and confirm the public banner and disabled order button;
add and deactivate a delivery area and confirm the checkout area list changes.

**Acceptance Scenarios**:

1. **Given** the store is open, **When** the admin switches it to "Closed", **Then** all public pages
   show a closed banner and "Place Order" is disabled immediately.
2. **Given** the store is closed, **When** the admin switches it back to "Open", **Then** ordering is
   enabled again.
3. **Given** the Delivery Areas tab, **When** the admin adds an area with a name and delivery fee,
   **Then** it appears in the checkout area selector.
4. **Given** an active delivery area, **When** the admin deactivates it, **Then** it no longer appears
   in the checkout selector and cannot be selected for new orders.
5. **Given** an area has invalid data (blank name, negative or non-numeric fee), **When** the admin
   saves, **Then** validation errors are shown and nothing is saved.

---

### User Story 9 - Browse Deals and Combos (Priority: P3)

A customer visits the Deals page to see highlighted family bundles and limited-time offers, then adds a
deal to the cart.

**Why this priority**: Deals drive average order value but are not required for a working ordering
loop; the home hero already surfaces the top deal.

**Independent Test**: Open the Deals page, confirm items flagged as deals are listed, add one to the
cart, and verify the cart reflects the deal price.

**Acceptance Scenarios**:

1. **Given** items are flagged as deals, **When** the customer opens `/deals`, **Then** those items
   are displayed with their prices and an add/customize action.
2. **Given** no items are flagged as deals, **When** the customer opens `/deals`, **Then** an empty
   state with a link back to the menu is shown.

---

### User Story 10 - Contact the Restaurant (Priority: P3)

A customer visits the Contact page to find the branch address on a map, phone number, WhatsApp link,
and opening hours.

**Why this priority**: Important for trust and support, but not on the critical ordering path.

**Independent Test**: Open `/contact` and confirm the map, address, phone, WhatsApp link, and hours are
displayed and usable on mobile.

**Acceptance Scenarios**:

1. **Given** the Contact page is open, **When** the customer views the branch details, **Then** the
   address with embedded map, phone number, WhatsApp quick-order link, and opening/closing hours are
   shown.
2. **Given** a mobile viewport, **When** the customer taps the phone number, **Then** the device's
   dialer is offered; tapping WhatsApp opens the chat link.

---

### Edge Cases

- **Empty cart at checkout**: Visiting `/checkout` with no items shows an empty-cart state and the
  checkout form/place-order action is unavailable.
- **Store closes mid-session**: Customer fills checkout while store is open, store closes, customer
  attempts to place order → request is rejected with a clear "store is closed" message and no order is
  created.
- **Item goes out of stock after being added to cart**: Cart flags the line as unavailable, excludes it
  from totals, and blocks checkout until removed.
- **Deal/featured item missing**: Home and Deals pages hide the hero/section or show an empty state
  rather than broken content.
- **Delivery area becomes inactive**: A previously selected area that is no longer active is cleared
  from checkout with an explanation and the customer must pick an active area.
- **Invalid phone formats**: Letters, spaces/symbols only, leading whitespace, or fewer than 10 digits
  are rejected with field-level messages; the entered value is preserved for correction.
- **Promo code edge cases**: Unknown code, expired code, minimum-order not met, code already applied,
  or code whose discount exceeds the subtotal (discount capped at subtotal; total never negative).
- **Network/API failure**: Menu load failure shows a retry state; order submission failure keeps cart
  and form data and allows retry; admin status update failure shows an error and restores the previous
  visible status.
- **Malformed or missing data**: Missing item image falls back to a placeholder; missing description
  shows the card without a broken layout; malformed order payload on the status page shows a friendly
  error state instead of crashing.
- **Unknown or invalid order ID**: `/order/[id]` with a non-existent or malformed ID shows "order not
  found" with a link to the menu.
- **Cancelled order viewed later**: Shows cancelled status; no further status transitions.
- **Admin status transition out of order**: Attempting to skip steps or change a terminal order is
  rejected.
- **Admin session expiry**: An expired admin session redirects to sign-in without exposing admin data;
  in-flight unsaved edits show a clear message.
- **Search with no matches / special characters**: Shows "no results" state; input containing emoji,
  punctuation, or very long text does not break the search.
- **Empty states across admin**: No orders, no menu items, no delivery areas each show a clear empty
  state with a relevant call to action.
- **Slow connection**: Every data-driven view displays a loading indicator before content or error.
- **Order with very long special instructions**: Input is length-limited with a visible counter/message
  and rejected/truncated consistently.
- **Repeated rapid clicks**: "Place Order" and "Add to Cart" ignore duplicate submissions while a
  request/action is in progress.

## Requirements *(mandatory)*

### Functional Requirements

#### Navigation & Discovery

- **FR-001**: System MUST provide a global sticky navigation accessible on all public pages with an
  "Order Now" call to action and a cart indicator showing the current item count.
- **FR-002**: Home page MUST feature a hero banner with the top deal/combo and an "Order Now" CTA
  leading to the menu.
- **FR-003**: Home page MUST show category shortcut cards that navigate to the corresponding menu
  category.
- **FR-004**: Home page MUST show a Trending/Best-sellers grid of items flagged as featured, a customer
  reviews section, and a delivery-timing notice.
- **FR-005**: Menu page MUST display categories in configured sort order as sticky tabs that filter
  the item list by category.
- **FR-006**: Menu page MUST provide a search input that filters items by name and description as the
  customer types and shows a "no results" message with a reset action when nothing matches.
- **FR-007**: Product cards MUST display the item image (with placeholder fallback), name, short
  description, base price, availability status, and an "Add"/"Customize" action.
- **FR-008**: Items marked out of stock MUST be visibly labeled and MUST NOT be addable to the cart.
- **FR-009**: Deals page MUST list all items flagged as deals with prices and add/customize actions,
  and show an empty state when none exist.
- **FR-010**: Contact page MUST display the branch address with an embedded map, phone number, tappable
  WhatsApp quick-order link, and opening/closing hours.

#### Customization & Pricing

- **FR-011**: System MUST show a customization modal/drawer when a customer chooses an item that has
  options; items without options MUST be addable directly.
- **FR-012**: The customization modal MUST render option groups in configured order, enforce exactly
  one selection for single-select groups, allow multiple selections for multi-select groups, and
  require a selection in every required group before "Add to Cart" is enabled.
- **FR-013**: The item price MUST recalculate immediately as options or quantity change using:
  `(Base Price + Sum of selected option price modifiers) × Quantity`. Size adjustments are expressed
  as option price modifiers.
- **FR-014**: Customers MUST be able to add optional special instructions per item (bounded length)
  before adding to cart.
- **FR-015**: The customization modal MUST be keyboard accessible: focus moves into the modal, focus
  does not escape while open, Escape/close returns focus to the triggering control.

#### Cart & Promotions

- **FR-016**: Cart contents (items, selected options, instructions, quantities) MUST persist across
  page refreshes and browser reopens on the same device.
- **FR-017**: Customers MUST be able to change item quantity, remove a line, and clear the cart.
- **FR-018**: Adding an identical configuration MUST merge into the existing line; a different
  configuration of the same item MUST create a separate line.
- **FR-019**: Cart MUST display line totals and a summary with subtotal, delivery fee, discount, and
  grand total, all recalculated immediately after any cart change.
- **FR-020**: Customers MUST be able to apply and remove one promo code at a time. Valid codes apply a
  discount shown as a separate line; invalid, expired, minimum-order-not-met, or already-applied codes
  MUST show a clear message and leave totals unchanged. Discount MUST NOT exceed the subtotal and the
  grand total MUST never be negative.
- **FR-021**: Items that become out of stock MUST be flagged unavailable in the cart, excluded from the
  total, and MUST be removed before checkout can proceed.
- **FR-022**: An empty cart MUST show an empty state with a link back to the menu.
- **FR-023**: Cart totals MUST NOT include any tax line; grand total = subtotal + delivery fee −
  discount.

#### Checkout & Orders

- **FR-024**: Checkout page MUST use a single-page layout with order summary and checkout form stacked
  on mobile and side-by-side on wider screens.
- **FR-025**: Customers MUST be able to choose between Delivery and Self-Pickup. Pickup MUST hide or
  disable address/area fields, make them not required, and set the delivery fee to zero.
- **FR-026**: When Delivery is selected, the customer MUST select one active delivery area from a
  configured list; the delivery fee MUST be taken from the selected area and reflected in the total.
- **FR-027**: Checkout MUST collect full name (required), phone number (required, numeric, at least 10
  digits), order type (required), delivery area and address (required only for Delivery), and optional
  order notes.
- **FR-028**: Checkout validation MUST run on submit, show field-level error messages, preserve entered
  values, and prevent order placement until all errors are resolved.
- **FR-029**: Payment MUST be Cash on Delivery only; no online payment option is presented in MVP.
- **FR-030**: Checkout MUST NOT require account creation or login.
- **FR-031**: When the store is Closed, all public pages MUST show a closed-store banner and the
  "Place Order" action MUST be disabled; any submitted order attempt while closed MUST be rejected.
- **FR-032**: On successful order placement, the system MUST create the order with status "Received",
  generate a unique readable order number, clear the cart, and redirect to `/order/[id]`.
- **FR-033**: If order placement fails, the customer MUST see a clear error message, retain cart and
  form input, and be able to retry. Duplicate submissions MUST be prevented.
- **FR-034**: System MUST enforce a required value, a numeric-only rule, and a minimum length of 10
  digits for phone numbers on both customer and admin-facing validation paths where applicable.

#### Order Confirmation & Tracking

- **FR-035**: Order confirmation/status page MUST display the order number, ordered items with selected
  options and special instructions, subtotal/delivery fee/discount/total, order type, delivery
  area/address for delivery orders, estimated time range, and current status.
- **FR-036**: Status progress MUST be shown as a 4-step bar: Received → Preparing → Out for Delivery →
  Delivered. For Self-Pickup orders, the third step MUST be labeled "Ready for Pickup".
- **FR-037**: Order status updates MUST be reflected on an open status page without manual refresh
  within 30 seconds.
- **FR-038**: Cancelled orders MUST show a prominent cancelled state with no active progress steps.
- **FR-039**: Each order MUST record an estimated preparation/delivery time range (for example, 30–45
  minutes) at creation and display it on the confirmation page.
- **FR-040**: An unknown or malformed order ID MUST show a friendly "order not found" page with a link
  to the menu. The status page MUST only ever show the single order addressed by its identifier and no
  other customer's data.

#### Admin — Access & Dashboard

- **FR-041**: The `/admin` area MUST be protected; unauthenticated visitors MUST be redirected to an
  admin sign-in page and no admin data may be shown.
- **FR-042**: Admin sign-in MUST use a credential-based login with a sign-out action and session
  persistence; an expired session MUST redirect to sign-in.
- **FR-043**: Admin dashboard MUST provide tabs: Live Orders, Menu Items, Delivery Areas, Store
  Settings.
- **FR-044**: Every admin tab MUST handle loading, empty, validation-error, and request-failure states
  with clear messages, and MUST NOT leave silent console errors.

#### Admin — Live Orders

- **FR-045**: Live Orders MUST list orders newest first showing order number, customer name, order type,
  item count, total, elapsed time, and status.
- **FR-046**: Live Orders MUST refresh automatically so new orders appear without manual refresh within
  30 seconds, and MUST trigger a visible notification alert (badge/indicator and alert) when a new
  order arrives.
- **FR-047**: Admin MUST be able to open an order to view full details: items with options and special
  instructions, customer name and phone, delivery area/address or pickup, and totals.
- **FR-048**: Admin MUST be able to advance an order through the allowed statuses
  (Received → Preparing → Out for Delivery → Delivered) and cancel an order only while it is in Received
  or Preparing. Invalid transitions MUST be rejected.
- **FR-049**: Admin status changes MUST be persisted and reflected on the customer's status page within
  30 seconds; a failed update MUST show an error and restore the previous visible status.

#### Admin — Menu Management

- **FR-050**: Admin MUST be able to add and edit menu items with name, description, category, base
  price, image, featured flag, deal flag, and availability status.
- **FR-051**: Admin MUST be able to toggle each menu item between "In Stock" and "Out of Stock"; the
  change MUST be reflected on customer-facing pages within 30 seconds.
- **FR-052**: Admin MUST be able to manage option groups and options per item: group name, required
  flag, single/multi-select behavior, option label, and price modifier.
- **FR-053**: Admin MUST be able to deactivate/remove an item from the customer menu without altering
  historical orders that reference it. Historical orders MUST retain the item name, options, and prices
  as ordered.
- **FR-054**: Admin menu forms MUST validate required fields, non-negative numeric prices, and valid
  category assignment, showing field-level errors and preserving input on failure.

#### Admin — Store Settings & Delivery Areas

- **FR-055**: Admin MUST be able to toggle store status between "Open" and "Closed"; the state MUST
  persist and take effect on public pages immediately (closed banner and disabled ordering).
- **FR-056**: Admin MUST be able to view, add, edit, and activate/deactivate delivery areas with a name
  and non-negative delivery fee; validation MUST reject blank names and negative or non-numeric fees.
- **FR-057**: Only active delivery areas MUST appear in the checkout area selector.
- **FR-058**: The Store Settings and Delivery Areas tabs MUST show a clear empty state when no areas
  exist, and a success or failure confirmation after save actions.

#### Cross-Cutting & Non-Functional

- **FR-059**: All views MUST be mobile-first and usable without horizontal scrolling from 360px wide
  through desktop widths.
- **FR-060**: All interactive controls on mobile MUST have a tap target of at least 44×44px.
- **FR-061**: All user-facing text MUST meet WCAG 2.1 AA contrast, and color alone MUST NOT be the only
  indicator of state (availability, errors, active status).
- **FR-062**: Food images MUST use a compressed modern format with lazy loading and fallback handling,
  and pages MUST render usable content within 3 seconds on a 4G mobile connection.
- **FR-063**: Spacing, color, typography, radius, and elevation MUST come from shared design tokens so
  all views share a consistent, appetizing high-contrast food theme with an energetic accent color for
  CTAs.
- **FR-064**: Every data-driven view MUST define loading, empty, invalid-input, and failure states with
  user-facing messages; normal operation MUST produce no console errors or warnings.
- **FR-065**: Order status and admin/new-order updates MUST be delivered without requiring users to
  reload the page (maximum visible delay 30 seconds).
- **FR-066**: Admin sign-in credentials and any configuration secrets MUST NOT be exposed in
  customer-facing pages or source artifacts.

### Key Entities

- **Category**: A menu grouping (Burgers, Pizzas, Sides, Deals, Drinks, Desserts). Key attributes:
  identifier, name, slug, sort order. Has many Menu Items.
- **MenuItem**: A sellable food or drink item. Key attributes: identifier, category reference, name,
  short description, base price, image reference, availability flag ("in stock"/"out of stock"),
  featured flag, deal flag. Belongs to one Category; has many Option Groups; may appear in many Orders
  via Order Items.
- **ItemOptionGroup**: A customization dimension for an item (for example "Size", "Spice Level",
  "Add-ons"). Key attributes: identifier, menu item reference, name, required flag, multi-select flag,
  display order. Belongs to one MenuItem; has many Options.
- **ItemOption**: A selectable choice within an option group. Key attributes: identifier, group
  reference, label, price modifier (may be zero or positive). Belongs to one ItemOptionGroup.
- **DeliveryArea**: A serviceable delivery zone with a fee. Key attributes: identifier, area name,
  delivery fee, active flag. Referenced by Delivery Orders.
- **PromoCode**: A discount code redeemable at checkout (preconfigured set; see Assumptions). Key
  attributes: code, discount type (percentage or fixed amount), discount value, minimum order amount,
  active flag, expiry date.
- **Order**: A customer order. Key attributes: identifier, unique readable order number, customer name,
  customer phone, order type (`DELIVERY` | `PICKUP`), delivery area reference (for delivery), delivery
  address (for delivery), order notes, subtotal, delivery fee, discount, grand total, promo code applied
  (if any), status (`RECEIVED` | `PREPARING` | `OUT_FOR_DELIVERY` | `DELIVERED` | `CANCELLED`),
  estimated time range, creation timestamp. Has many Order Items; references one DeliveryArea for
  delivery orders.
- **OrderItem**: A snapshot line within an order. Key attributes: identifier, order reference, menu item
  reference, item name at order time, quantity, unit price at order time, selected options snapshot,
  special instructions. Belongs to one Order; references a MenuItem.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time visitor on a mobile device can find an item, customize it, and add it to the
  cart in under 2 minutes.
- **SC-002**: A first-time customer can complete guest checkout, from cart to confirmation page, in
  under 3 minutes.
- **SC-003**: 95% of page views show usable content within 3 seconds on a 4G mobile connection, and
  food images do not block first interaction.
- **SC-004**: 100% of cart contents and totals survive a page refresh or browser reopen on the same
  device.
- **SC-005**: 100% of displayed item, cart, and order totals match the configured prices, option
  modifiers, fees, and discounts across all option combinations tested.
- **SC-006**: 100% of checkout attempts with missing/invalid required fields or a closed store are
  blocked with a clear message and do not create an order.
- **SC-007**: New orders appear in the admin Live Orders list within 30 seconds of placement without a
  manual refresh, and at least one visible notification is shown.
- **SC-008**: Admin status updates appear on a customer's open order status page within 30 seconds.
- **SC-009**: All public and admin views are usable with no horizontal scroll from 360px to 1440px, and
  all mobile tap targets meet the 44×44px minimum.
- **SC-010**: All user-facing text meets WCAG 2.1 AA contrast, and modals are fully operable by keyboard
  including Escape-to-close and focus return.
- **SC-011**: Normal end-to-end operation (browse → customize → cart → checkout → track; admin manage
  order/menu/settings) produces zero console errors or warnings and no unhandled failures.
- **SC-012**: Out-of-scope capabilities (multi-branch, live GPS tracking, online payments, customer
  accounts/loyalty) are absent from the delivered MVP; no screens or navigation entries advertise them.

## Verification Plan *(mandatory)*

### Manual Checks

- **VC-001**: Open the home page on a mobile viewport (360px) → Hero deal with "Order Now" CTA,
  category shortcuts, trending grid, reviews, and delivery-timing notice are visible; no horizontal
  scroll; tapping "Order Now" opens the menu.
- **VC-002**: On the menu page, switch categories and search for an item, then search for a nonsense
  term → Items filter correctly; sticky tabs remain visible; nonsense search shows a "no results"
  message with a reset action.
- **VC-003**: Open a customizable item and select options, toggle quantity, add special instructions,
  and add to cart → "Add to Cart" stays disabled until required options are chosen; price matches
  `(base + modifiers) × quantity`; cart line shows options and instructions.
- **VC-004**: In the cart, change quantity, remove a line, add the same item with a different option set,
  apply a valid promo code, then an invalid promo code, then refresh the page → Totals update
  immediately; invalid code shows an error and leaves totals unchanged; discount never exceeds subtotal;
  cart survives refresh with identical contents and totals.
- **VC-005**: Complete checkout as Delivery with an active area and valid name/phone/address → Delivery
  fee matches the selected area; order is created with status "Received"; cart clears; confirmation
  page shows order number, items, totals, and estimated time.
- **VC-006**: Complete checkout as Pickup → Address/area are not required and delivery fee is zero;
  confirmation page labels the third step "Ready for Pickup".
- **VC-007**: Submit checkout with blank name, non-numeric phone, 9-digit phone, and no address for
  Delivery → Field-level errors appear, no order is created, entered values remain.
- **VC-008**: Toggle the store to "Closed" from admin, then as a customer open the menu and checkout →
  Closed banner is visible on public pages and "Place Order" is disabled; any order attempt is rejected;
  toggling back to "Open" restores ordering.
- **VC-009**: As admin, create/edit a menu item, set an option group required, mark an item out of
  stock, and deactivate a menu item referenced by an earlier order → Customer menu reflects each change;
  out-of-stock item cannot be added; historical order still shows the original item details.
- **VC-010**: As admin, add and deactivate a delivery area, then open checkout as a customer → Active
  area appears in the selector; deactivated area does not.
- **VC-011**: Place a customer order while the admin Live Orders tab is open, then advance its status
  through Received → Preparing → Out for Delivery → Delivered while the customer status page is open →
  Admin sees the new order with a visible alert and updated status; customer status page reflects each
  update without manual refresh; after Delivered, no further transitions are offered.
- **VC-012**: Attempt to open `/admin` while signed out, then sign in, sign out, and revisit `/admin` →
  Signed-out access redirects to sign-in; sign-out ends access; no admin data leaks on the sign-in page.
- **VC-013**: Open `/order/<nonexistent-id>`, deactivate the network mid-browse, and reopen the app →
  Unknown order shows a friendly "order not found" page; network failure shows a retry/error state with
  no crash or blank screen; console stays free of errors in normal flows.
- **VC-014**: Keyboard-only pass: tab through the menu, open a customization modal, select an option,
  close with Escape, tab through checkout → Focus is visibly indicated, moves into the modal, does not
  escape it, returns to the trigger on close, and all controls are reachable.
- **VC-015**: Resize every public page and admin tab at 360px, 768px, and 1440px and inspect contrast of
  text over banners and buttons → No horizontal scroll, tap targets are at least 44×44px, and text
  contrast meets WCAG 2.1 AA.

### Automated Checks

*To be finalized in `plan.md` once the implementation stack and test harness are selected.*

- **VC-016**: Price calculation tests for item totals across option combinations and quantities,
  including required-group enforcement and promo discount capping → All computed totals match the
  formula in FR-013 and FR-020/FR-023.
- **VC-017**: Checkout validation tests for name, phone (numeric, min 10 digits), delivery area/address
  requirements, closed-store rejection, and duplicate-submit prevention → All invalid cases are
  rejected without creating orders; valid cases create exactly one order.
- **VC-018**: Persistence check: add configured items, reload the page and reopen the browser on the
  same device → Items, options, and totals are unchanged.
- **VC-019**: Order status transition rules and unknown-order handling produce expected results for
  every allowed and disallowed transition.

## Assumptions

- "FastBite" is a placeholder brand name used throughout this specification until the owner confirms
  the final brand.
- Single branch, single admin role (one credential-based admin account). Customer accounts are not
  part of the MVP.
- Currency is a single store-configured currency; no multi-currency or tax calculations in the MVP.
- Grand total = subtotal + delivery fee − discount; no taxes or tips.
- Est. delivery/preparation time is shown as a fixed range per order (for example 30–45 minutes) set
  at order creation; no live rider tracking.
- Promo codes are a preconfigured set (for example, seeded/managed outside the MVP admin UI unless the
  plan adds a small admin surface); one code per order, no stacking, discount applies to the subtotal
  only and is capped at the subtotal.
- For Self-Pickup orders, the third status step is displayed as "Ready for Pickup".
- Admin may cancel an order only while it is in Received or Preparing.
- Deals are Menu Items flagged as deals; the home hero highlights a featured deal item. Customer reviews
  are static, curated content for the MVP and not admin-managed.
- Special instructions are optional, single-field per order item, and length-limited (for example 200
  characters).
- Search matches item name and description case-insensitively.
- Order status pages are accessed via the unique order identifier; no customer login is required, and a
  page exposes only that order's data.
- Menu item images are supplied by the admin via an image reference (URL or upload); missing images
  fall back to a placeholder.
- The external map on the Contact page is an embed provided by Google Maps; WhatsApp link opens the
  WhatsApp chat for the configured branch number.
- Online payment gateways, multi-branch management, loyalty/wallet features, and GPS tracking are Phase
  2 and MUST NOT be built in the MVP.
