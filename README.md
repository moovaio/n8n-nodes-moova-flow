# @moova/n8n-nodes-moova-flow

n8n community nodes for the [Moova Flow B2B and SaaS APIs](https://docs.moova.io).

Moova Flow is Moova's last-mile delivery platform. With these nodes an n8n workflow can quote, create, label and track shipments, operate them as a logistics operator, and react to the status notices Moova sends.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/n8n-community-license/) workflow automation platform.

- [Installation](#installation)
- [Credentials](#credentials)
- [Moova Flow](#moova-flow)
- [Moova Flow SaaS](#moova-flow-saas)
- [Moova Flow Trigger](#moova-flow-trigger)
- [Example workflows](#example-workflows)
- [Usage notes](#usage-notes)
- [Compatibility](#compatibility)
- [Development](#development)
- [Resources](#resources)
- [License](#license)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation.

The package name is `@moova/n8n-nodes-moova-flow`.

It adds three nodes and two credentials:

| Name | Type | Purpose |
| --- | --- | --- |
| Moova Flow | Action node | Calls the Moova Flow B2B API, for companies that ship with Moova |
| Moova Flow SaaS | Action node | Calls the Moova Flow SaaS API, for logistics operators |
| Moova Flow Trigger | Trigger node | Receives the webhook notices Moova sends |
| Moova Flow API | Credential | Authenticates the Moova Flow node |
| Moova Flow SaaS API | Credential | Authenticates the Moova Flow SaaS node |

## Credentials

The **Moova Flow API** credential has three fields.

| Field | Description |
| --- | --- |
| Environment | **Production** calls `https://api-prod.moova.io`. **Testing** calls `https://api-dev.moova.io`, where nothing is delivered or billed. |
| App ID | Identifies your account. It is sent as the `appId` query parameter of every request. |
| App Key | The secret of your account. It is sent as the `Authorization` header, without a `Bearer` prefix. |

Each environment has its own App ID and App Key.
Testing credentials come from `https://dev.moova.io` and production credentials from `https://dashboard.moova.io`.
A key from one environment does not work in the other.

**Test** in the credential window lists one shipment to check that Moova accepts the App ID and the App Key.

The **Moova Flow SaaS API** credential has the same three fields.
The SaaS API has its own App ID and App Key, different from the B2B ones and with wider access.
**Test** lists the stores of the account to check them.

## Moova Flow

### Shipment

| Operation | API call | What it does |
| --- | --- | --- |
| Create | `POST /b2b/shippings` | Creates a shipment. Moova quotes it and geolocates both addresses. |
| Get | `GET /b2b/shippings/{id}` | Retrieves a shipment with its current status and status history. |
| Get by Internal Code | `GET /b2b/shippings/external/{internalCode}` | Retrieves a shipment by the internal code you sent when creating it. |
| Get Many | `GET /b2b/shippings` | Lists shipments with filters and sorting. |
| Update | `PUT /b2b/shippings/{id}` | Corrects an address, a contact, the scheduled date or other data. |
| Change Status | `POST /b2b/shippings/{id}/{status}` | Moves a shipment to Ready, Ready at Store, Canceled or To Be Returned. |
| Get Label | `GET /b2b/shippings/{id}/label` | Retrieves the label as a PDF link, ZPL, HTML or structured data. |
| Get Evidence | `GET /b2b/shippings/{id}/photos` | Lists the photos, signature and comments the courier left. |

### Budget

| Operation | API call | What it does |
| --- | --- | --- |
| Get | `POST /b2b/v2/budgets` | Quotes a shipment from addresses split into street, number, city, state, postal code and country. |
| Get by Full Address | `POST /b2b/v1/budgets` | Quotes a shipment when each address is a single line of text. |
| Estimate by Postal Code | `POST /b2b/budgets/estimate` | Estimates a price when only the destination postal code is known. |

### Shipment Setting

| Operation | API call | What it does |
| --- | --- | --- |
| Get Many | `GET /b2b/shipping-setting-options` | Lists the special settings a shipment accepts, with their IDs. |

### Warehouse

| Operation | API call | What it does |
| --- | --- | --- |
| Get Closest | `GET /b2b/warehouses/closest` | Finds the Moova warehouse closest to an address. |

## Moova Flow SaaS

The SaaS API is the operator side of Moova Flow: one App ID sees the shipments of every company the operator works with.

### Shipment

| Operation | API call | What it does |
| --- | --- | --- |
| Get | `GET /saas/shippings/{id}` | Retrieves a shipment with its status history. Takes the full ID or the 8-character short ID. |
| Get Many | `GET /saas/shippings` | Lists shipments with filters and sorting. |
| Update | `PUT /saas/shippings/{id}` | Corrects an address, a contact, the scheduled date or the references of a shipment. |
| Change Status | `POST /saas/status` | Moves a shipment to another status, as its courier or as the operator. |

- **Get Many** has the filters of the B2B node, plus **Short ID** and an option to load the status history.
- A search without filters can take close to a minute on a large account, so filter by date.
- **Simplify** also returns the short ID, the company ID and the creation date.
- **Update** changes only the fields you add. An address stays as it is unless a street, a Google Place ID or a Moova place ID is sent.

### Changing a status as an operator

- **Status** lists every Moova status. Moova rejects one the shipment cannot reach from its current status.
- **Incidence**, **Canceled** and **To Be Returned** need a **Reason**, which is a Moova reason code such as `absent_client`.
- **Delivered** needs the receiver fields. Moova asks for all of them, so the empty ones are sent empty.
- **Courier ID** is optional. Without it Moova keeps the courier already assigned to the shipment.
- **Details (JSON)** adds any other detail Moova stores with the status change.

### Budget

| Operation | API call | What it does |
| --- | --- | --- |
| Get | `POST /saas/v2/budgets` | Quotes a shipment from addresses split into street, number, city, state, postal code and country. |
| Get by Full Address | `POST /saas/budgets` | Quotes a shipment when each address is a single line of text. |
| Estimate by Postal Code | `POST /saas/budgets/estimate` | Estimates a price when only the destination postal code is known. |

The fields are the same as in the B2B node.

## Moova Flow Trigger

The trigger starts a workflow each time Moova sends a notice, and emits one item per notice.

Moova keeps a single webhook URL per account.
The trigger does not register its URL in Moova, because doing so would replace the URL your account already uses.
You load it by hand, once.

### Setup

1. Add **Moova Flow Trigger** to a workflow and finish building the workflow.
2. Activate the workflow.
3. Open the trigger, select **Webhook URLs** and copy the **Production URL**.
4. Open the API page of the Moova Dashboard for your environment:
   - Testing: `https://dev.moova.io/company/api`
   - Production: `https://dashboard.moova.io/company/api`
5. Paste the Production URL as the webhook URL, with the `POST` method, and save.

Loading the URL replaces any webhook URL the account had before.

### Keep the workflow active

Moova expects a `200` or `201` answer to every notice.
When it gets anything else it sends the notice again, up to 7 times, 10 minutes apart.
After the seventh attempt, about 70 minutes later, Moova turns the webhook off for the whole account.
It stays off until you turn it on again from the Dashboard.

An inactive workflow does not answer on the Production URL, so deactivating it for more than an hour turns the webhook off.
Remove the URL from the Dashboard before you deactivate the workflow for long.

Do not load the **Test URL** in Moova: it only answers while **Listen for test event** is running.

The trigger answers `200` to every notice it accepts, including the ones your filters skip.

### Parameters

| Parameter | Description |
| --- | --- |
| Trigger On | **Status Changed** starts the workflow when a shipment moves to a new status. **Evidence Added** starts it on notices without a status, such as a new delivery photo. Both are selected by default. |
| Statuses | The statuses that start the workflow. Leave it empty to start on every status change. |
| Verification Header Name | The name of a secret header every request must carry, for example `X-Moova-Secret`. Leave it empty to accept every request. |
| Verification Header Value | The value that header must carry. |

### Verification header

Moova does not sign its notices.
To make sure a request comes from your Moova account, add a header with a secret value to the webhook in the Moova Dashboard, and set the same name and value in the trigger.

A request without the header, or with a different value, gets a `403` answer and does not start the workflow.
Moova counts a `403` as a missed delivery, so a mismatch between the Dashboard and the trigger also turns the webhook off after 7 attempts.

The header value is stored in the workflow as a node parameter, not in an n8n credential.

### Notices

A status notice carries the shipment `id`, its `status` and a `date`.
An evidence notice carries an `event`, for example `ShippingPhotoWasCreated`, and no `status`.

Moova can send the same status more than once for one shipment, for example when a delivery is retried or returned.
Design the workflow so that a repeated notice does no harm.

## Example workflows

### Create a shipment and print its label

1. **Moova Flow > Budget > Get** quotes the delivery before the order is confirmed.
2. **Moova Flow > Shipment > Create** with **Flow** set to **Manual** creates the shipment as a draft.
3. **Moova Flow > Shipment > Get Label** with **Format** set to **PDF** returns a link to the label.
4. **Moova Flow > Shipment > Change Status** with **Ready** marks the package as ready for pickup.

### Tell a customer that a shipment was delivered

1. **Moova Flow Trigger** with **Trigger On** set to **Status Changed** and **Statuses** set to **Delivered** starts the workflow.
2. **Moova Flow > Shipment > Get** with the `id` of the notice retrieves the shipment.
3. An email or chat node sends the message.

### Report a delivery as an operator

1. **Moova Flow SaaS > Shipment > Get Many** with the **Short ID** filter finds the shipment.
2. **Moova Flow SaaS > Shipment > Change Status** with **Delivered** and the receiver fields closes the delivery.

## Usage notes

### Units and dates

- Weights are in grams and dimensions in centimeters.
- A date with a time zone offset is converted to UTC, which is what Moova expects in **Scheduled Date**.
- A date without an offset is sent as written.

### Addresses

Create accepts an address in five formats: **Full Address**, **Street and Number**, **Coordinates**, **Google Place ID** and **Moova Place ID**.
Pick one per address in **Origin Address Format** and **Destination Address Format**.

### Shipping types and settings

- The shipping types available depend on your Moova account, so **Shipping Type** is a text field, for example `regular`.
- **Setting Names or IDs** loads the special settings from Moova. **Shipment Setting > Get Many** returns the same list with its IDs.

### Changing a status

**Change Status** offers the four statuses an API client can set: **Ready**, **Ready at Store**, **Canceled** and **To Be Returned**.
**Canceled** and **To Be Returned** need a **Reason**.

### Labels

| Format | Output |
| --- | --- |
| PDF | A `label` field with a link to the PDF file. Download it with an HTTP Request node. |
| ZPL | The label code in `content`. |
| HTML | The label markup in `content`. |
| Structured Data | The label data as JSON, to render your own label. |

### Listing shipments

- **Return All** requests page after page until Moova has no more shipments. Moova returns up to 500 shipments per page.
- **Filters** covers status, internal code, internal order ID and date ranges.
- **Custom Filters (JSON)** takes an array of Moova filters, each with a `key`, an `operator` and a `value`:

```json
[{ "key": "status", "operator": "in", "value": ["READY", "CONFIRMED"] }]
```

The `key` is the snake_case column name from the Moova documentation, for example `created_at` or `external_code`.

### When Moova rejects a request

The node turns Moova's answers into messages that say what happened and what to change.

| Message | Meaning |
| --- | --- |
| Moova did not accept the credentials | The App ID or the App Key does not belong to the environment selected in the credential. |
| Moova has no rate for this shipment (Budget not found) | No rate matches the origin, destination, shipping type and package size. |
| A shipment with this internal code already exists | Moova already has a shipment with that **Internal Code**. |
| Moova could not validate the request | A field is missing or malformed. The description lists what Moova reported. |
| Shipment not found | The ID or internal code does not exist in the selected environment. |
| Moova did not allow this status change | The shipment cannot reach that status from its current one, or details are missing. |
| Moova did not recognize the App ID | No SaaS application has the App ID of the credential. |

Turn on **Continue On Fail** in the node settings to keep the workflow running and handle these cases yourself.

## Compatibility

This package needs n8n 2.46.1 or later.

## Development

```bash
npm install
npm run build
npm run lint
npm run dev
```

`npm run dev` starts a local n8n with the nodes loaded.

On Node.js 25 the native build of a development dependency of the n8n tooling fails during `npm install`.
`npm install --ignore-scripts` skips it, and is enough to build and lint.

## Resources

- [Moova API documentation](https://docs.moova.io), in Spanish
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)

## License

[MIT](LICENSE)
