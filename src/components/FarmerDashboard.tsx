import { useEffect, useState } from 'react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { ArrowRight, ScanLine, Sprout } from 'lucide-react';
import { authFetch } from '../lib/firebase';
import type {
  DetectionRecord,
  FarmerDashboardData,
  WorkspacePage,
} from '../types/krishi';

ChartJS.register(
  ArcElement,
  Tooltip,
  Legend,
  CategoryScale,
  LinearScale,
  BarElement,
);

interface FarmerDashboardProps {
  farmerName: string;
  onNavigate: (page: WorkspacePage) => void;
  onSelectDetection: (record: DetectionRecord) => void;
}

export function FarmerDashboard({
  farmerName,
  onNavigate,
  onSelectDetection,
}: FarmerDashboardProps) {
  const [data, setData] = useState<FarmerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    authFetch('/api/dashboard/farmer')
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok) throw new Error(json.error || 'Failed to load dashboard');
        return json as FarmerDashboardData;
      })
      .then((res) => {
        if (active) {
          setData(res);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load dashboard.',
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-28 bg-white border border-[#DCE4DD] rounded-xl"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 h-72 bg-white border border-[#DCE4DD] rounded-xl" />
          <div className="lg:col-span-7 h-72 bg-white border border-[#DCE4DD] rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 bg-white border border-[#DCE4DD] rounded-xl">
        <p className="text-sm text-[#B91C1C]">
          {error || 'Dashboard data could not be loaded.'}
        </p>
      </div>
    );
  }

  const hasScans = data.totalScans > 0;

  const doughnutData = {
    labels: ['Healthy Foliage', 'Diseased Detections'],
    datasets: [
      {
        data: hasScans ? [data.healthyCount, data.diseasedCount] : [1, 0],
        backgroundColor: hasScans ? ['#165B3A', '#C2410C'] : ['#DCE4DD', '#EEF3EE'],
        borderColor: '#FFFFFF',
        borderWidth: 2,
      },
    ],
  };

  const cropLabels =
    data.cropBreakdown.length > 0
      ? data.cropBreakdown.map((c) => c.cropName)
      : ['No scans yet'];

  const barData = {
    labels: cropLabels,
    datasets: [
      {
        label: 'Healthy',
        data:
          data.cropBreakdown.length > 0
            ? data.cropBreakdown.map((c) => c.healthy)
            : [0],
        backgroundColor: '#165B3A',
        borderRadius: 4,
      },
      {
        label: 'Diseased',
        data:
          data.cropBreakdown.length > 0
            ? data.cropBreakdown.map((c) => c.diseased)
            : [0],
        backgroundColor: '#C2410C',
        borderRadius: 4,
      },
    ],
  };

  return (
    <div className="space-y-8">
      {/* Welcome header row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#14221B] tracking-tight">
            Welcome back, {farmerName}
          </h1>
          <p className="text-sm text-[#4F6358] mt-1">
            Monitor leaf scan health, active field plots, and recent pathology
            findings.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('crops')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#14221B] bg-white border border-[#DCE4DD] rounded-lg hover:bg-[#EEF3EE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sprout className="w-4 h-4 text-[#165B3A]" />
            Manage Crops
          </button>
          <button
            type="button"
            onClick={() => onNavigate('detect')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ScanLine className="w-4 h-4" />
            Scan Leaf Image
          </button>
        </div>
      </div>

      {/* 4-column KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white border border-[#DCE4DD] rounded-xl">
          <p className="text-xs font-medium text-[#4F6358]">Total Leaf Scans</p>
          <p className="font-mono text-3xl font-semibold text-[#14221B] mt-2 tabular-nums">
            {data.totalScans}
          </p>
          <p className="text-xs text-[#4F6358] mt-1">
            {data.activePlots} active crop plot
            {data.activePlots === 1 ? '' : 's'} · {data.totalAcreage} ac
          </p>
        </div>

        <div className="p-5 bg-white border border-[#DCE4DD] rounded-xl">
          <p className="text-xs font-medium text-[#4F6358]">Healthy Crops</p>
          <p className="font-mono text-3xl font-semibold text-[#15803D] mt-2 tabular-nums">
            {data.healthyCount}
          </p>
          <p className="text-xs text-[#4F6358] mt-1 tabular-nums">
            {hasScans
              ? `${Math.round((data.healthyCount / data.totalScans) * 100)}% healthy rate`
              : 'No scans completed yet'}
          </p>
        </div>

        <div className="p-5 bg-white border border-[#DCE4DD] rounded-xl">
          <p className="text-xs font-medium text-[#4F6358]">
            Diseased Detections
          </p>
          <p className="font-mono text-3xl font-semibold text-[#B91C1C] mt-2 tabular-nums">
            {data.diseasedCount}
          </p>
          <p className="text-xs text-[#4F6358] mt-1 tabular-nums">
            {hasScans
              ? `${Math.round((data.diseasedCount / data.totalScans) * 100)}% requiring attention`
              : 'Upload a leaf to screen'}
          </p>
        </div>

        <div className="p-5 bg-white border border-[#DCE4DD] rounded-xl">
          <p className="text-xs font-medium text-[#4F6358]">
            Most Frequent Disease
          </p>
          <p className="font-display text-xl font-semibold text-[#14221B] mt-2 truncate">
            {data.mostFrequentDisease}
          </p>
          <p className="text-xs text-[#4F6358] mt-2">
            Based on your stored detection history
          </p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-6 bg-white border border-[#DCE4DD] rounded-xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-[#14221B]">
              Crop Health Distribution
            </h2>
            <span className="text-xs text-[#4F6358] font-mono tabular-nums">
              {data.totalScans} scans
            </span>
          </div>
          <div className="h-60 flex items-center justify-center">
            {hasScans ? (
              <Doughnut
                data={doughnutData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  cutout: '66%',
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: { boxWidth: 12, color: '#4F6358', font: { size: 12 } },
                    },
                  },
                }}
              />
            ) : (
              <div className="text-center">
                <p className="text-sm text-[#4F6358]">
                  Run your first leaf scan to visualize healthy vs. diseased
                  ratios.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('detect')}
                  className="mt-4 px-4 py-2 text-xs font-medium text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] cursor-pointer"
                >
                  Open Leaf Scanner
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 p-6 bg-white border border-[#DCE4DD] rounded-xl">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-[#14221B]">
              Detections by Crop Type
            </h2>
            <span className="text-xs text-[#4F6358]">
              Healthy vs. Diseased counts
            </span>
          </div>
          <div className="h-60">
            <Bar
              data={barData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                  y: {
                    beginAtZero: true,
                    ticks: { stepSize: 1, color: '#4F6358' },
                    grid: { color: '#EEF3EE' },
                  },
                  x: {
                    ticks: { color: '#4F6358' },
                    grid: { display: false },
                  },
                },
                plugins: {
                  legend: {
                    position: 'bottom',
                    labels: { boxWidth: 12, color: '#4F6358', font: { size: 12 } },
                  },
                },
              }}
            />
          </div>
        </div>
      </div>

      {/* Recent Detection History + Practical Farming Tips */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-[#DCE4DD] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#DCE4DD] flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#14221B]">
              Recent Detection Reports
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-[#165B3A] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              View all history
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {data.recentDetections.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-[#4F6358]">
                No leaf scans recorded yet. Upload a crop leaf photo or try one
                of our built-in botanical test leaves to see real AI diagnosis.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('detect')}
                className="mt-4 px-4 py-2 text-sm font-medium text-white bg-[#165B3A] rounded-lg hover:bg-[#11482E] cursor-pointer"
              >
                Start First Leaf Scan
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE4DD] text-xs font-medium text-[#4F6358] bg-[#F7F9F7]">
                    <th className="py-2.5 px-4">Crop</th>
                    <th className="py-2.5 px-4">Condition</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Confidence</th>
                    <th className="py-2.5 px-4 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3EE] text-sm">
                  {data.recentDetections.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => onSelectDetection(item)}
                      className="hover:bg-[#F7F9F7] cursor-pointer transition-colors"
                    >
                      <td className="py-3 px-4 font-medium text-[#14221B]">
                        {item.cropName}
                      </td>
                      <td className="py-3 px-4 text-[#4F6358]">
                        {item.predictedDisease}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={
                            item.isHealthy
                              ? 'text-[#15803D] font-medium'
                              : 'text-[#B91C1C] font-medium'
                          }
                        >
                          {item.isHealthy ? 'Healthy' : item.severity}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#14221B]">
                        {item.confidenceScore.toFixed(1)}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums text-[#4F6358]">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white border border-[#DCE4DD] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-[#14221B]">
              Daily Field Care Checklist
            </h2>
            <ul className="mt-4 space-y-4 text-sm text-[#4F6358]">
              <li className="pb-3 border-b border-[#EEF3EE]">
                <p className="font-medium text-[#14221B]">
                  01. Morning Root-Zone Irrigation
                </p>
                <p className="mt-0.5 text-xs leading-relaxed">
                  Water at soil level before 9:00 AM so foliage dries rapidly
                  and fungal spore germination stays low.
                </p>
              </li>
              <li className="pb-3 border-b border-[#EEF3EE]">
                <p className="font-medium text-[#14221B]">
                  02. Inspect Lower Leaves First
                </p>
                <p className="mt-0.5 text-xs leading-relaxed">
                  Early blight and leaf spots almost always appear on shaded
                  lower canopy leaves before moving upward.
                </p>
              </li>
              <li>
                <p className="font-medium text-[#14221B]">
                  03. Sanitize Tools Between Rows
                </p>
                <p className="mt-0.5 text-xs leading-relaxed">
                  Clean pruning shears and avoid handling wet foliage to limit
                  bacterial and viral carryover.
                </p>
              </li>
            </ul>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('weather')}
            className="mt-6 w-full py-2.5 text-sm font-medium text-[#165B3A] bg-[#EEF3EE] rounded-lg hover:bg-[#E1ECE3] transition-colors cursor-pointer"
          >
            Check Today&apos;s Weather Risk
          </button>
        </div>
      </div>
    </div>
  );
}
