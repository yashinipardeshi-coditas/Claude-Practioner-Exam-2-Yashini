const SEVERITIES = ['SEV1', 'SEV2', 'SEV3', 'SEV4'];
const STATUSES = ['Open', 'Investigating', 'Mitigated', 'Resolved'];
const NEXT_STATUS = { Open: 'Investigating', Investigating: 'Mitigated', Mitigated: 'Resolved' };
const LIMITS = { title: 200, description: 5000 };
module.exports = { SEVERITIES, STATUSES, NEXT_STATUS, LIMITS };
