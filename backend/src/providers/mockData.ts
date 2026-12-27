/** Every person, address and identifier here is made up. Emails use the reserved example.com domain. */
export const MOCK_PAYLOADS: Record<string, unknown> = {
  // Complete single record with additional fields
  '9000000001': {
    status: 'success',
    result: [
      {
        name: 'Aarav Demo Mehrotra',
        fname: 'Vikram Demo Mehrotra',
        num: '919000000001',
        alt: '919000000214',
        circle: 'Maharashtra & Goa',
        email: 'aarav.demo@example.com',
        address: 'Flat 12B, Sample Residency, Demo Road, Kothrud',
        city: 'Pune',
        district: 'Pune',
        state: 'Maharashtra',
        pin_code: '411038',
        aadhar: '000011112222',
        country_code: '+91',
        operator: 'Demo Telecom',
        number_type: 'Mobile, prepaid',
        record_id: 'REC-DEMO-1042',
        verificationStatus: 'Verified',
        data_source: 'Fictional sample set',
        last_updated: '2026-11-18',
        is_active: true,
        languages: ['Marathi', 'Hindi', 'English'],
        access_group: 'demo-west',
      },
    ],
    developer: 'Example Developer',
    channel: 'https://example.com/join-us',
  },

  // Two records for one number
  '9000000002': {
    status: true,
    result: [
      {
        name: 'Ishita Sample Kulkarni',
        fname: 'Madhav Sample Kulkarni',
        num: '9000000002',
        alt: '9000000388',
        circle: 'Karnataka',
        email: 'ishita.sample@example.com',
        address: '48 Placeholder Layout, 3rd Cross',
        city: 'Mysuru',
        state: 'Karnataka',
        pin_code: '570001',
        operator: 'Demo Telecom',
        record_id: 'REC-DEMO-2001',
        last_updated: '2026-09-02',
        access_group: 'demo-south',
      },
      {
        name: 'Rohan Sample Kulkarni',
        num: '9000000002',
        circle: 'Karnataka',
        city: 'Hubballi',
        state: 'Karnataka',
        record_id: 'REC-DEMO-2002',
        last_updated: '2024-03-27',
        access_group: 'demo-south',
      },
      // Outside every demo account's entitlement, so it must never be returned or counted.
      { name: 'Not Entitled', num: '9000000002', access_group: 'sealed' },
    ],
  },

  // Sparse record
  '9000000003': {
    status: 'success',
    result: [
      { name: 'Tara Placeholder', fname: '', num: '9000000003', alt: null, circle: 'Kerala', email: 'N/A', access_group: 'demo-south' },
    ],
  },

  // Nested additional information
  '9000000004': {
    status: 'success',
    result: [
      {
        name: 'Kabir Example Sethi',
        fname: 'Arjun Example Sethi',
        num: '9000000004',
        alt: '9000000461',
        circle: 'Delhi',
        email: 'kabir.example@example.com',
        address: '7 Specimen Enclave, Block C',
        city: 'New Delhi',
        state: 'Delhi',
        pin_code: '110001',
        operator: 'Demo Telecom',
        number_type: 'Mobile, postpaid',
        recordId: 'REC-DEMO-4004',
        verification_status: 'Verified',
        dataSource: 'Fictional sample set',
        lastUpdated: '2026-12-01',
        confidence_score: 0.94,
        ported: false,
        tags: ['Postpaid', 'Business'],
        verification: { method: 'Document check', checked_on: '2026-11-30', passed: true, officer_name: 'Hidden Person' },
        service_plan: { name: 'Demo Unlimited', renewal: { cycle: 'Monthly', autoRenew: true }, add_ons: ['Roaming', 'Data 5 GB'] },
        access_group: 'demo-north',
      },
    ],
  },

  // Sensitive and unsafe values that must be filtered
  '9000000005': {
    status: 'success',
    result: [
      {
        name: 'Neel <b>Specimen</b> Rao<script>alert(1)</script>',
        fname: 'Dev Specimen Rao',
        num: '9000000005',
        alt: '9000000577',
        circle: 'Andhra Pradesh',
        email: 'neel.specimen@example.com',
        address: '22 Test Colony, contact 9000000599, ID 0000 1111 2222',
        city: 'Vijayawada',
        aadhar: '000011112222',
        pan_number: 'AAAAA0000A',
        date_of_birth: '1990-01-01',
        bankAccount: '000000000000',
        some_new_field: 'Not reviewed yet',
        profile_link: 'https://example.com/promo',
        record_id: 'REC-DEMO-5005',
        data_source: 'Fictional sample set',
        access_group: 'demo-south',
      },
    ],
  },

  '9000000006': { status: 'success', result: [] },
  '9000000010': 'unexpected plain text',
  '9000000011': { status: 'success', result: [{ name: 'Sealed Person', num: '9000000011', access_group: 'sealed' }] },
};

export const MOCK_SAMPLES = [
  { number: '9000000001', label: 'Complete record' },
  { number: '9000000002', label: 'Multiple records' },
  { number: '9000000003', label: 'Missing details' },
  { number: '9000000004', label: 'Nested fields' },
  { number: '9000000005', label: 'Sensitive fields' },
  { number: '9000000006', label: 'No records' },
  { number: '9000000007', label: 'Timeout' },
  { number: '9000000009', label: 'Source error' },
] as const;
