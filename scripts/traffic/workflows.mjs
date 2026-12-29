// Demo workflows for the traffic generator. Each one uses a different part of n8n, and
// none of them calls an external service, so a run needs no credentials.

export const WORKFLOW_PREFIX = '[traffic] ';

const X_STEP = 220;

/** A linear chain of nodes. Each node connects to the next one. */
function chain(nodes) {
	const connections = {};
	for (let i = 0; i < nodes.length - 1; i++) {
		connections[nodes[i].name] = {
			main: [[{ node: nodes[i + 1].name, type: 'main', index: 0 }]],
		};
	}
	return connections;
}

function place(nodes) {
	return nodes.map((node, index) => ({
		id: `traffic-${index}`,
		position: [index * X_STEP, 0],
		...node,
	}));
}

function webhook(path, httpMethod, responseMode = 'lastNode') {
	return {
		name: 'Webhook',
		type: 'n8n-nodes-base.webhook',
		typeVersion: 2,
		webhookId: path,
		parameters: { path, httpMethod, responseMode, options: {} },
	};
}

function code(name, jsCode) {
	return { name, type: 'n8n-nodes-base.code', typeVersion: 2, parameters: { jsCode } };
}

function setField(name, value) {
	return {
		name,
		type: 'n8n-nodes-base.set',
		typeVersion: 3.4,
		parameters: {
			assignments: { assignments: [{ id: 'queue', name: 'queue', type: 'string', value }] },
			includeOtherFields: true,
			options: {},
		},
	};
}

function workflow(name, nodes, connections = chain(nodes)) {
	return {
		name: `${WORKFLOW_PREFIX}${name}`,
		nodes: place(nodes),
		connections,
		settings: { executionOrder: 'v1', saveDataSuccessExecution: 'all' },
	};
}

function ordersWorkflow() {
	const nodes = [
		webhook('traffic-orders', 'POST'),
		code(
			'Price Order',
			`const { customer, items } = $input.first().json.body;
if (!Array.isArray(items) || items.length === 0) throw new Error('Order has no items');
const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
const discount = subtotal > 500 ? subtotal * 0.1 : 0;
return [{ json: { customer, lines: items.length, subtotal, discount, total: subtotal - discount } }];`,
		),
		{
			name: 'Is Large Order',
			type: 'n8n-nodes-base.if',
			typeVersion: 2.2,
			parameters: {
				conditions: {
					options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 2 },
					combinator: 'and',
					conditions: [
						{
							id: 'large',
							leftValue: '={{ $json.total }}',
							rightValue: 250,
							operator: { type: 'number', operation: 'gt' },
						},
					],
				},
				options: {},
			},
		},
		setField('Priority Queue', 'priority'),
		setField('Standard Queue', 'standard'),
	];
	const to = (node) => [{ node, type: 'main', index: 0 }];
	return workflow('Orders', nodes, {
		Webhook: { main: [to('Price Order')] },
		'Price Order': { main: [to('Is Large Order')] },
		'Is Large Order': { main: [to('Priority Queue'), to('Standard Queue')] },
	});
}

function reportWorkflow() {
	return workflow('Report', [
		webhook('traffic-report', 'GET'),
		{
			name: 'Random Users',
			type: 'n8n-nodes-base.debugHelper',
			typeVersion: 1,
			parameters: { category: 'randomData', randomDataType: 'user', randomDataCount: 50 },
		},
		code(
			'Group By Domain',
			`const domains = {};
for (const { json } of $input.all()) {
  const domain = json.email.split('@')[1];
  domains[domain] = (domains[domain] ?? 0) + 1;
}
return [{ json: { users: $input.all().length, domains } }];`,
		),
	]);
}

function cpuWorkflow() {
	return workflow('CPU', [
		webhook('traffic-cpu', 'GET'),
		code(
			'Count Primes',
			`const limit = Math.min(Number($input.first().json.query.limit) || 20000, 200000);
let primes = 0;
for (let n = 2; n <= limit; n++) {
  let prime = true;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; }
  if (prime) primes++;
}
return [{ json: { limit, primes } }];`,
		),
	]);
}

function slowWorkflow() {
	return workflow('Slow', [
		webhook('traffic-slow', 'GET'),
		{
			name: 'Wait',
			type: 'n8n-nodes-base.wait',
			typeVersion: 1.1,
			parameters: { amount: 1, unit: 'seconds' },
		},
		code('Done', 'return [{ json: { waited: true } }];'),
	]);
}

function failingWorkflow() {
	return workflow('Failing', [
		webhook('traffic-failing', 'POST'),
		{
			name: 'Throw Error',
			type: 'n8n-nodes-base.debugHelper',
			typeVersion: 1,
			parameters: {
				category: 'throwError',
				throwErrorType: 'NodeOperationError',
				throwErrorMessage: 'Payment provider rejected the charge (demo error)',
			},
		},
	]);
}

export function buildWorkflows() {
	return [ordersWorkflow(), reportWorkflow(), cpuWorkflow(), slowWorkflow(), failingWorkflow()];
}
