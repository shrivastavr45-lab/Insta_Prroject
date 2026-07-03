/* Project Clarity — Data & Configuration */

const PERMISSION_CATEGORIES = [
  {
    id: 'personalization',
    name: 'Personalization',
    icon: 'sparkle',
    permissions: [
      {
        id: 'feed_personalization',
        name: 'Feed Personalization',
        purpose: 'Customize your feed based on your interests',
        whyNeeded: 'Helps show you content you care about from accounts you follow and discover new creators.',
        status: true,
        required: false,
        learnMore: 'We use your activity, follows, and interactions to rank posts in your feed. You can still see all posts chronologically when this is off.'
      },
      {
        id: 'content_recommendations',
        name: 'Content Recommendations',
        purpose: 'Suggest Reels, posts, and accounts you may like',
        whyNeeded: 'Powers Explore, Suggested Posts, and account recommendations across Instagram.',
        status: true,
        required: false,
        learnMore: 'Recommendations are based on accounts you follow, posts you engage with, and topics you search for.'
      }
    ]
  },
  {
    id: 'advertising',
    name: 'Advertising',
    icon: 'megaphone',
    permissions: [
      {
        id: 'ads_personalization',
        name: 'Ads Personalization',
        purpose: 'Show ads based on your activity on and off Instagram',
        whyNeeded: 'Allows advertisers to reach people similar to their existing customers and show more relevant ads.',
        status: false,
        required: false,
        learnMore: 'When disabled, you will still see ads, but they may be less relevant to your interests. Advertisers cannot target you based on your Instagram activity.'
      },
      {
        id: 'off_platform_activity',
        name: 'Off-Platform Activity',
        purpose: 'Use activity from partner apps and websites for ads',
        whyNeeded: 'Helps businesses measure ad performance and show you products you viewed on other sites.',
        status: false,
        required: false,
        learnMore: 'This includes data from websites and apps that use Meta technologies like the Meta Pixel.'
      }
    ]
  },
  {
    id: 'location',
    name: 'Location',
    icon: 'location',
    permissions: [
      {
        id: 'precise_location',
        name: 'Precise Location',
        purpose: 'Access your device location for nearby features',
        whyNeeded: 'Enables location tags, nearby place suggestions, and location-based content in Stories.',
        status: true,
        required: false,
        learnMore: 'Location is only accessed when you use location features. We do not track your location in the background.'
      },
      {
        id: 'location_history',
        name: 'Location History',
        purpose: 'Save places you visit for personalized features',
        whyNeeded: 'Powers location-based recommendations and helps you rediscover places you have been.',
        status: false,
        required: false,
        learnMore: 'Location history is stored on your device and can be deleted at any time.'
      }
    ]
  },
  {
    id: 'contacts',
    name: 'Contacts',
    icon: 'contacts',
    permissions: [
      {
        id: 'contact_sync',
        name: 'Contact Sync',
        purpose: 'Find friends from your phone contacts',
        whyNeeded: 'Helps you connect with people you know who are already on Instagram.',
        status: true,
        required: false,
        learnMore: 'Contacts are hashed and matched securely. We do not store your full contact list on our servers.'
      }
    ]
  },
  {
    id: 'camera',
    name: 'Camera',
    icon: 'camera',
    permissions: [
      {
        id: 'camera_access',
        name: 'Camera Access',
        purpose: 'Take photos and videos within Instagram',
        whyNeeded: 'Required for Stories, Reels, and posting content directly from the app.',
        status: true,
        required: true,
        learnMore: 'Camera access is only used when you open the camera within Instagram. You can revoke this in device settings.'
      }
    ]
  },
  {
    id: 'microphone',
    name: 'Microphone',
    icon: 'microphone',
    permissions: [
      {
        id: 'microphone_access',
        name: 'Microphone Access',
        purpose: 'Record audio for videos and voice messages',
        whyNeeded: 'Enables Reels with sound, voice notes in DMs, and live broadcasts.',
        status: true,
        required: false,
        learnMore: 'Microphone is only active when you are recording. We do not listen in the background.'
      }
    ]
  },
  {
    id: 'photos',
    name: 'Photos',
    icon: 'photos',
    permissions: [
      {
        id: 'photo_library',
        name: 'Photo Library Access',
        purpose: 'Access photos and videos from your device',
        whyNeeded: 'Lets you share existing photos and videos in posts, Stories, and messages.',
        status: true,
        required: false,
        learnMore: 'Instagram only accesses photos you select. We never scan your entire library.'
      }
    ]
  },
  {
    id: 'analytics',
    name: 'Analytics',
    icon: 'chart',
    permissions: [
      {
        id: 'usage_analytics',
        name: 'Usage Analytics',
        purpose: 'Help improve Instagram with usage data',
        whyNeeded: 'Aggregated data helps us fix bugs, improve performance, and develop new features.',
        status: true,
        required: false,
        learnMore: 'Data is anonymized and aggregated. It cannot be used to identify you personally.'
      },
      {
        id: 'crash_reports',
        name: 'Crash Reports',
        purpose: 'Automatically send crash and error reports',
        whyNeeded: 'Helps our engineering team identify and fix issues that affect your experience.',
        status: true,
        required: false,
        learnMore: 'Reports may include device info and app state at the time of the crash, but not your personal content.'
      }
    ]
  },
  {
    id: 'third_party',
    name: 'Third-party Sharing',
    icon: 'share',
    permissions: [
      {
        id: 'third_party_apps',
        name: 'Third-party App Data',
        purpose: 'Share data with connected third-party apps',
        whyNeeded: 'Powers integrations like cross-posting, shopping, and creator tools.',
        status: false,
        required: false,
        learnMore: 'You control which apps have access. You can revoke access for any connected app at any time.'
      },
      {
        id: 'data_portability',
        name: 'Data Portability',
        purpose: 'Allow data transfer to authorized services',
        whyNeeded: 'Required under DPDP Act to let you move your data to other platforms if you choose.',
        status: true,
        required: false,
        learnMore: 'Data transfers are encrypted and logged. You will receive a receipt for every transfer.'
      }
    ]
  }
];

const CONSENT_HISTORY = [
  {
    id: 'h1',
    date: 'Today',
    timestamp: '2026-07-03T09:15:00+05:30',
    title: 'Ads Personalization Disabled',
    description: 'You withdrew consent for personalized advertising based on your Instagram activity.',
    type: 'withdrawn',
    details: {
      permission: 'Ads Personalization',
      previousStatus: 'Granted',
      newStatus: 'Withdrawn',
      reason: 'User-initiated change via Clarity Hub',
      policyVersion: '2026.06.1'
    }
  },
  {
    id: 'h2',
    date: 'Yesterday',
    timestamp: '2026-07-02T14:30:00+05:30',
    title: 'Location Enabled',
    description: 'You granted consent for precise location access when using location features.',
    type: 'granted',
    details: {
      permission: 'Precise Location',
      previousStatus: 'Withdrawn',
      newStatus: 'Granted',
      reason: 'User-initiated change via Clarity Hub',
      policyVersion: '2026.06.1'
    }
  },
  {
    id: 'h3',
    date: '2 weeks ago',
    timestamp: '2026-06-19T10:00:00+05:30',
    title: 'Policy Updated',
    description: 'Instagram updated its Privacy Policy to comply with the Digital Personal Data Protection Act, 2023.',
    type: 'policy',
    details: {
      policyVersion: '2026.06.1',
      previousVersion: '2026.04.2',
      summary: 'Added explicit consent mechanisms, data retention timelines, and grievance redressal process for Indian users.',
      effectiveDate: 'June 19, 2026'
    }
  },
  {
    id: 'h4',
    date: '3 weeks ago',
    timestamp: '2026-06-12T16:45:00+05:30',
    title: 'Contact Sync Enabled',
    description: 'You granted consent to sync contacts for friend discovery.',
    type: 'granted',
    details: {
      permission: 'Contact Sync',
      previousStatus: 'Withdrawn',
      newStatus: 'Granted',
      reason: 'User-initiated change during onboarding',
      policyVersion: '2026.04.2'
    }
  },
  {
    id: 'h5',
    date: '1 month ago',
    timestamp: '2026-06-03T11:20:00+05:30',
    title: 'Project Clarity Activated',
    description: 'You reviewed and accepted the updated privacy consent framework for Instagram India.',
    type: 'policy',
    details: {
      policyVersion: '2026.04.2',
      summary: 'Initial consent collection under DPDP Act compliance framework.',
      effectiveDate: 'June 3, 2026'
    }
  }
];

const POLICY_UPDATES = [
  {
    id: 'pu1',
    title: 'DPDP Act Compliance Update',
    date: 'June 19, 2026',
    version: '2026.06.1',
    summary: 'Updated consent mechanisms, data retention policies, and grievance process for Indian users.',
    isNew: true
  },
  {
    id: 'pu2',
    title: 'Project Clarity Launch',
    date: 'June 3, 2026',
    version: '2026.04.2',
    summary: 'Introduced Privacy Health Score, consent management hub, and digital consent receipts.',
    isNew: false
  },
  {
    id: 'pu3',
    title: 'Third-party Data Sharing',
    date: 'April 15, 2026',
    version: '2026.04.1',
    summary: 'Clarified data sharing practices with connected third-party applications.',
    isNew: false
  }
];

const RECOMMENDED_ACTIONS = [
  {
    id: 'ra1',
    title: 'Review ad personalization settings',
    description: 'You recently disabled ads personalization. Review the impact on your experience.',
    priority: 'high',
    action: 'manage-consent',
    category: 'advertising'
  },
  {
    id: 'ra2',
    title: 'Enable two-factor authentication',
    description: 'Add an extra layer of security to protect your account.',
    priority: 'medium',
    action: 'external'
  },
  {
    id: 'ra3',
    title: 'Review connected apps',
    description: '2 third-party apps have access to your data. Review permissions.',
    priority: 'medium',
    action: 'manage-consent',
    category: 'third_party'
  }
];

const DATA_USAGE_SUMMARY = [
  { label: 'Profile & Account', size: '2.4 MB', items: 1 },
  { label: 'Posts & Stories', size: '1.2 GB', items: 847 },
  { label: 'Messages', size: '340 MB', items: 12400 },
  { label: 'Activity & Interactions', size: '18 MB', items: 45200 },
  { label: 'Ad Preferences', size: '120 KB', items: 34 },
  { label: 'Consent Records', size: '48 KB', items: 12 }
];

const PRIVACY_FAQ = [
  {
    q: 'What is Project Clarity?',
    a: 'Project Clarity is Instagram\'s privacy and consent management experience designed for compliance with India\'s Digital Personal Data Protection Act (DPDP). It gives you clear control over how your data is used.'
  },
  {
    q: 'How is my Privacy Health Score calculated?',
    a: 'Your score reflects how well your privacy settings align with your preferences. Granting only the permissions you need and regularly reviewing settings increases your score.'
  },
  {
    q: 'Can I withdraw consent at any time?',
    a: 'Yes. Under the DPDP Act, withdrawing consent must be as easy as granting it. You can change any optional permission instantly from the Clarity Hub.'
  },
  {
    q: 'What is a consent receipt?',
    a: 'A digital record of every consent change you make, including timestamp, permissions changed, and policy version. You can download receipts for your records.'
  },
  {
    q: 'How long is my data retained?',
    a: 'Data retention varies by type. Account data is kept while your account is active. Activity logs are retained for 90 days. You can request deletion at any time.'
  }
];

const CONSENT_VERSION = '2026.06.1';
const POLICY_VERSION = '2026.06.1';
