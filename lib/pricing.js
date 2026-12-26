'use strict';

/**
 * CloudWise pricing configuration — 100% CONFIGURABLE sample data.
 *
 * IMPORTANT: Rates below are *estimated on-demand list prices* for popular
 * US-East regions, collected for demonstration/education. They are NOT
 * billing data. Adjust numbers freely — every calculation in the app reads
 * from this single source (see README → "Configuring pricing").
 */

const pricingConfig = {
  currency: 'USD',
  hoursPerMonth: 730,

  regions: [
    { id: 'us-east', label: 'US East (N. Virginia)', multiplier: 1.0 },
    { id: 'us-west', label: 'US West (Oregon)', multiplier: 1.02 },
    { id: 'eu-west', label: 'EU (Ireland)', multiplier: 1.04 },
    { id: 'ap-south', label: 'Asia Pacific (Mumbai)', multiplier: 1.06 },
    { id: 'ap-southeast', label: 'Asia Pacific (Singapore)', multiplier: 1.08 },
  ],

  billingModels: {
    on_demand: { label: 'On-Demand', short: 'On-Demand', discount: 0, note: 'Pay per hour, cancel anytime' },
    reserved_1yr: { label: 'Reserved (1 year)', short: 'Reserved 1y', discount: 0.31, note: 'Commit for 1 year' },
    reserved_3yr: { label: 'Reserved (3 years)', short: 'Reserved 3y', discount: 0.52, note: 'Commit for 3 years' },
    spot: { label: 'Spot / Preemptible', short: 'Spot', discount: 0.65, note: 'Up to 90% off, can be interrupted' },
  },

  providers: {
    aws: {
      id: 'aws',
      name: 'AWS',
      fullName: 'Amazon Web Services',
      color: '#FF9900',
      storagePerGBMonth: 0.10,
      bandwidthPerGB: 0.09,
      freeEgressGB: 100,
      instances: [
        { id: 't3.small', name: 't3.small', family: 'general', vcpu: 2, ramGB: 2, hourly: 0.0208 },
        { id: 't3.medium', name: 't3.medium', family: 'general', vcpu: 2, ramGB: 4, hourly: 0.0416 },
        { id: 't3.large', name: 't3.large', family: 'general', vcpu: 2, ramGB: 8, hourly: 0.0832 },
        { id: 't3.xlarge', name: 't3.xlarge', family: 'general', vcpu: 4, ramGB: 16, hourly: 0.1664 },
        { id: 'm6i.large', name: 'm6i.large', family: 'general', vcpu: 2, ramGB: 8, hourly: 0.096 },
        { id: 'm6i.xlarge', name: 'm6i.xlarge', family: 'general', vcpu: 4, ramGB: 16, hourly: 0.192 },
        { id: 'm6i.2xlarge', name: 'm6i.2xlarge', family: 'general', vcpu: 8, ramGB: 32, hourly: 0.384 },
        { id: 'c6i.large', name: 'c6i.large', family: 'compute', vcpu: 2, ramGB: 4, hourly: 0.09 },
        { id: 'c6i.xlarge', name: 'c6i.xlarge', family: 'compute', vcpu: 4, ramGB: 8, hourly: 0.17 },
        { id: 'c6i.2xlarge', name: 'c6i.2xlarge', family: 'compute', vcpu: 8, ramGB: 16, hourly: 0.34 },
        { id: 'r6i.large', name: 'r6i.large', family: 'memory', vcpu: 2, ramGB: 16, hourly: 0.126 },
        { id: 'r6i.xlarge', name: 'r6i.xlarge', family: 'memory', vcpu: 4, ramGB: 32, hourly: 0.252 },
        { id: 'r6i.2xlarge', name: 'r6i.2xlarge', family: 'memory', vcpu: 8, ramGB: 64, hourly: 0.504 },
      ],
    },
    azure: {
      id: 'azure',
      name: 'Azure',
      fullName: 'Microsoft Azure',
      color: '#0078D4',
      storagePerGBMonth: 0.05,
      bandwidthPerGB: 0.087,
      freeEgressGB: 100,
      instances: [
        { id: 'B2s', name: 'B2s', family: 'general', vcpu: 2, ramGB: 4, hourly: 0.0416 },
        { id: 'B2ms', name: 'B2ms', family: 'general', vcpu: 2, ramGB: 8, hourly: 0.0832 },
        { id: 'B4ms', name: 'B4ms', family: 'general', vcpu: 4, ramGB: 16, hourly: 0.166 },
        { id: 'D2s_v5', name: 'D2s v5', family: 'general', vcpu: 2, ramGB: 8, hourly: 0.096 },
        { id: 'D4s_v5', name: 'D4s v5', family: 'general', vcpu: 4, ramGB: 16, hourly: 0.192 },
        { id: 'D8s_v5', name: 'D8s v5', family: 'general', vcpu: 8, ramGB: 32, hourly: 0.384 },
        { id: 'F2s_v2', name: 'F2s v2', family: 'compute', vcpu: 2, ramGB: 4, hourly: 0.0852 },
        { id: 'F4s_v2', name: 'F4s v2', family: 'compute', vcpu: 4, ramGB: 8, hourly: 0.169 },
        { id: 'F8s_v2', name: 'F8s v2', family: 'compute', vcpu: 8, ramGB: 16, hourly: 0.336 },
        { id: 'E2s_v5', name: 'E2s v5', family: 'memory', vcpu: 2, ramGB: 16, hourly: 0.126 },
        { id: 'E4s_v5', name: 'E4s v5', family: 'memory', vcpu: 4, ramGB: 32, hourly: 0.252 },
        { id: 'E8s_v5', name: 'E8s v5', family: 'memory', vcpu: 8, ramGB: 64, hourly: 0.504 },
      ],
    },
    gcp: {
      id: 'gcp',
      name: 'Google Cloud',
      fullName: 'Google Cloud Platform',
      color: '#34A853',
      storagePerGBMonth: 0.04,
      bandwidthPerGB: 0.12,
      freeEgressGB: 200,
      instances: [
        { id: 'e2-small', name: 'e2-small', family: 'general', vcpu: 2, ramGB: 2, hourly: 0.0167 },
        { id: 'e2-medium', name: 'e2-medium', family: 'general', vcpu: 2, ramGB: 4, hourly: 0.0335 },
        { id: 'e2-standard-2', name: 'e2-standard-2', family: 'general', vcpu: 2, ramGB: 8, hourly: 0.067 },
        { id: 'e2-standard-4', name: 'e2-standard-4', family: 'general', vcpu: 4, ramGB: 16, hourly: 0.134 },
        { id: 'e2-standard-8', name: 'e2-standard-8', family: 'general', vcpu: 8, ramGB: 32, hourly: 0.269 },
        { id: 'n2-standard-2', name: 'n2-standard-2', family: 'general', vcpu: 2, ramGB: 8, hourly: 0.0972 },
        { id: 'n2-standard-4', name: 'n2-standard-4', family: 'general', vcpu: 4, ramGB: 16, hourly: 0.1944 },
        { id: 'c2-standard-4', name: 'c2-standard-4', family: 'compute', vcpu: 4, ramGB: 16, hourly: 0.2083 },
        { id: 'c2-standard-8', name: 'c2-standard-8', family: 'compute', vcpu: 8, ramGB: 16, hourly: 0.4167 },
        { id: 'n2-highmem-2', name: 'n2-highmem-2', family: 'memory', vcpu: 2, ramGB: 16, hourly: 0.1162 },
        { id: 'n2-highmem-4', name: 'n2-highmem-4', family: 'memory', vcpu: 4, ramGB: 32, hourly: 0.2325 },
        { id: 'n2-highmem-8', name: 'n2-highmem-8', family: 'memory', vcpu: 8, ramGB: 64, hourly: 0.4649 },
      ],
    },
    digitalocean: {
      id: 'digitalocean',
      name: 'DigitalOcean',
      fullName: 'DigitalOcean',
      color: '#0080FF',
      storagePerGBMonth: 0.10,
      bandwidthPerGB: 0.01,
      freeEgressGB: 1000,
      instances: [
        { id: 's-1vcpu-2gb', name: 'Basic 1GB droplet', family: 'general', vcpu: 1, ramGB: 2, hourly: 0.0088 },
        { id: 's-2vcpu-2gb', name: 'Basic 2GB droplet', family: 'general', vcpu: 2, ramGB: 2, hourly: 0.0178 },
        { id: 's-2vcpu-4gb', name: 'Basic 4GB droplet', family: 'general', vcpu: 2, ramGB: 4, hourly: 0.0329 },
        { id: 's-4vcpu-8gb', name: 'Basic 8GB droplet', family: 'general', vcpu: 4, ramGB: 8, hourly: 0.0658 },
        { id: 'g-2vcpu-8gb', name: 'General 8GB', family: 'general', vcpu: 2, ramGB: 8, hourly: 0.0863 },
        { id: 'g-4vcpu-16gb', name: 'General 16GB', family: 'general', vcpu: 4, ramGB: 16, hourly: 0.1726 },
        { id: 'c-2', name: 'CPU-Optimized 2', family: 'compute', vcpu: 2, ramGB: 4, hourly: 0.0575 },
        { id: 'c-4', name: 'CPU-Optimized 4', family: 'compute', vcpu: 4, ramGB: 8, hourly: 0.115 },
        { id: 'c-8', name: 'CPU-Optimized 8', family: 'compute', vcpu: 8, ramGB: 16, hourly: 0.23 },
        { id: 'm-2vcpu-16gb', name: 'Memory-Optimized 16GB', family: 'memory', vcpu: 2, ramGB: 16, hourly: 0.115 },
        { id: 'm-4vcpu-32gb', name: 'Memory-Optimized 32GB', family: 'memory', vcpu: 4, ramGB: 32, hourly: 0.23 },
      ],
    },
  },
};

const round = (n, d = 2) => {
  const f = Math.pow(10, d);
  return Math.round((n + Number.EPSILON) * f) / f;
};

/** Smallest/cheapest instance of a provider that satisfies a spec. */
function findCheapestInstance(provider, vcpu, ramGB) {
  const fits = provider.instances.filter((i) => i.vcpu >= vcpu && i.ramGB >= ramGB);
  if (!fits.length) return null;
  return fits.slice().sort((a, b) => a.hourly - b.hourly)[0];
}

/** All instances of a provider that satisfy a spec, cheapest first. */
function findFittingInstances(provider, vcpu, ramGB) {
  return provider.instances
    .filter((i) => i.vcpu >= vcpu && i.ramGB >= ramGB)
    .sort((a, b) => a.hourly - b.hourly);
}

module.exports = {
  pricingConfig,
  round,
  findCheapestInstance,
  findFittingInstances,
};
