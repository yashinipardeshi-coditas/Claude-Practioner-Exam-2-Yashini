import React from 'react';
export const SEVERITIES = ['SEV1', 'SEV2', 'SEV3', 'SEV4'];
export const Badge = ({ sev }) => <span className={`badge ${sev}`}>{sev}</span>;
