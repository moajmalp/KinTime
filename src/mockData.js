export const mockData = {
  superadmin: {
    id: 'admin-1',
    name: 'Me',
    role: 'Superadmin',
    patients: [
      { id: 'p-1', name: 'Mother' },
      { id: 'p-2', name: 'Father' }
    ]
  },
  patients: [
    {
      id: 'p-1',
      name: 'Mother',
      role: 'Patient',
      settings: { showPillImages: true, enableOverdueAlerts: true, simpleMode: false },
      medications: [
        {
          id: 'm-1',
          name: 'Lisinopril',
          time: '8:00 AM',
          pill_description: 'Round white pill, 10mg',
          special_instructions: 'Take with food',
          image_url: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=400&h=400&fit=crop',
          pills_remaining: 30,
          isTaken: false
        },
        {
          id: 'm-2',
          name: 'Atorvastatin',
          time: '8:00 PM',
          pill_description: 'Oval yellow pill, 20mg',
          special_instructions: '',
          image_url: '', // Test fallback
          pills_remaining: 4,
          isTaken: true
        }
      ]
    },
    {
      id: 'p-2',
      name: 'Father',
      role: 'Patient',
      settings: { showPillImages: true, enableOverdueAlerts: true, simpleMode: false },
      medications: [
        {
          id: 'm-3',
          name: 'Metformin',
          time: '8:00 AM',
          pill_description: 'Large white tablet, 500mg',
          special_instructions: 'Take after breakfast',
          image_url: '', // Test fallback
          pills_remaining: 15,
          isTaken: false
        },
        {
          id: 'm-4',
          name: 'Amlodipine',
          time: '8:00 PM',
          pill_description: 'Small round white pill, 5mg',
          special_instructions: '',
          image_url: 'https://images.unsplash.com/photo-1471864190281-a93a3070b6de?w=400&h=400&fit=crop',
          pills_remaining: 2,
          isTaken: false
        }
      ]
    }
  ]
};
