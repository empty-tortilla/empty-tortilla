export { EmptyTortillaStatistic } from './statistic';

export interface StatisticProps {
  label?: string;
  value?: string | number;
  valuePrefix?: string;
  valueSuffix?: string;
  description?: string;
  trend?: 'up' | 'down' | 'flat';
  trendValue?: string;
  trendLabel?: string;
  outerClass?: string;
  labelClass?: string;
  valueClass?: string;
  prefixClass?: string;
  suffixClass?: string;
  trendClass?: string;
  descriptionClass?: string;
}
