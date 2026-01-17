import * as React from "react";
import { PieChart, pieArcLabelClasses } from "@mui/x-charts/PieChart";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { useDrawingArea } from "@mui/x-charts/hooks";
import { styled } from "@mui/material/styles";

// Convert hex color to rgba with opacity
const hexToRgba = (hex, alpha) => {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

// Define colors for appointment statuses
const statusColors = {
  pending: "#fbbf24", // yellow-400
  approved: "#10b981", // green-500
  rejected: "#ef4444", // red-500
  rescheduled: "#3b82f6", // blue-500
};

// Define colors for units (using pastel colors)
const unitColors = {
  default: "#a78bfa", // purple-400
  unit1: "#f472b6", // pink-400
  unit2: "#60a5fa", // blue-400
  unit3: "#34d399", // emerald-400
  unit4: "#fbbf24", // amber-400
};

const StyledText = styled("text")(({ theme }) => ({
  fill: "white",
  textAnchor: "middle",
  dominantBaseline: "central",
  fontSize: 24,
  fontWeight: "bold",
}));

function PieCenterLabel({ children }) {
  const { width, height, left, top } = useDrawingArea();
  return (
    <StyledText x={left + width / 2} y={top + height / 2}>
      {children}
    </StyledText>
  );
}

export default function AppointmentPieChart({ appointments = [] }) {
  const [view, setView] = React.useState("status");
  const handleViewChange = (event, newView) => {
    if (newView !== null) {
      setView(newView);
    }
  };

  // Calculate total appointments
  const totalCount = appointments.length;

  // Prepare status data
  const statuses = ["pending", "approved", "rejected", "rescheduled"];
  const statusData = statuses.map((status) => {
    const count = appointments.filter(
      (apt) => apt.appointmentStatus === status
    ).length;
    return {
      id: status,
      label: `${status.charAt(0).toUpperCase() + status.slice(1)}:`,
      value: count,
      percentage: totalCount > 0 ? (count / totalCount) * 100 : 0,
      color: statusColors[status] || statusColors.default,
    };
  });

  // Prepare unit data
  const unitMap = {};
  appointments.forEach((apt) => {
    const unitName = apt.unit?.name || "Unknown";
    if (!unitMap[unitName]) {
      unitMap[unitName] = 0;
    }
    unitMap[unitName]++;
  });

  const units = Object.keys(unitMap);
  const unitColorKeys = Object.keys(unitColors);
  const unitData = units.map((unitName, index) => {
    const count = unitMap[unitName];
    const colorKey = unitColorKeys[index % unitColorKeys.length];
    return {
      id: unitName,
      label: `${unitName}:`,
      value: count,
      percentage: totalCount > 0 ? (count / totalCount) * 100 : 0,
      color: unitColors[colorKey] || unitColors.default,
    };
  });

  // Prepare status breakdown by unit
  const statusUnitData = units.flatMap((unitName) => {
    const unitAppointments = appointments.filter(
      (apt) => (apt.unit?.name || "Unknown") === unitName
    );
    return statuses
      .map((status) => {
        const count = unitAppointments.filter(
          (apt) => apt.appointmentStatus === status
        ).length;
        if (count === 0) return null;
        const baseColor =
          unitData.find((d) => d.id === unitName)?.color || unitColors.default;
        return {
          id: `${unitName}-${status}`,
          label: status,
          value: count,
          percentage:
            unitAppointments.length > 0
              ? (count / unitAppointments.length) * 100
              : 0,
          color: hexToRgba(baseColor, 0.7),
        };
      })
      .filter(Boolean);
  });

  // Prepare unit breakdown by status
  const unitStatusData = statuses.flatMap((status) => {
    const statusAppointments = appointments.filter(
      (apt) => apt.appointmentStatus === status
    );
    return units
      .map((unitName) => {
        const count = statusAppointments.filter(
          (apt) => (apt.unit?.name || "Unknown") === unitName
        ).length;
        if (count === 0) return null;
        const baseColor = statusColors[status] || statusColors.default;
        return {
          id: `${status}-${unitName}`,
          label: unitName,
          value: count,
          percentage:
            statusAppointments.length > 0
              ? (count / statusAppointments.length) * 100
              : 0,
          color: hexToRgba(baseColor, 0.7),
        };
      })
      .filter(Boolean);
  });

  const innerRadius = 80;
  const middleRadius = 180;

  if (totalCount === 0) {
    return (
      <Box sx={{ width: "100%", textAlign: "center", py: 4 }}>
        <Typography variant="h6" sx={{ color: "white" }}>
          No appointments data available
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%", textAlign: "center" }}>
      <Typography variant="h5" gutterBottom sx={{ color: "white" }}>
        Appointment Statistics
      </Typography>
      <ToggleButtonGroup
        color="primary"
        size="small"
        value={view}
        exclusive
        onChange={handleViewChange}
        sx={{ mb: 2 }}
      >
        <ToggleButton
          value="status"
          sx={{
            color: "white",
            "&.Mui-selected": {
              backgroundColor: "rgba(255, 255, 255, 0.2)",
              color: "white",
            },
            "&:hover": {
              backgroundColor: "rgba(255, 255, 255, 0.1)",
            },
          }}
        >
          View by Status
        </ToggleButton>
        <ToggleButton
          value="unit"
          sx={{
            color: "white",
            "&.Mui-selected": {
              backgroundColor: "rgba(255, 255, 255, 0.2)",
              color: "white",
            },
            "&:hover": {
              backgroundColor: "rgba(255, 255, 255, 0.1)",
            },
          }}
        >
          View by Unit
        </ToggleButton>
      </ToggleButtonGroup>
      <Box sx={{ display: "flex", justifyContent: "center", height: 600 }}>
        {view === "status" ? (
          <PieChart
            series={[
              {
                innerRadius,
                outerRadius: middleRadius,
                data: statusData,
                arcLabel: (item) =>
                  `${item.id} (${item.percentage.toFixed(0)}%)`,
                valueFormatter: ({ value }) =>
                  `${value} out of ${totalCount} (${(
                    (value / totalCount) *
                    100
                  ).toFixed(0)}%)`,
                highlightScope: { fade: "global", highlight: "item" },
                highlighted: { additionalRadius: 2 },
                cornerRadius: 3,
              },
              {
                innerRadius: middleRadius,
                outerRadius: middleRadius + 20,
                data: unitStatusData,
                arcLabel: (item) =>
                  `${item.label} (${item.percentage.toFixed(0)}%)`,
                arcLabelRadius: 240,
                valueFormatter: ({ value }) =>
                  `${value} out of ${totalCount} (${(
                    (value / totalCount) *
                    100
                  ).toFixed(0)}%)`,
                highlightScope: { fade: "global", highlight: "item" },
                highlighted: { additionalRadius: 2 },
                cornerRadius: 3,
              },
            ]}
            sx={{
              [`& .${pieArcLabelClasses.root}`]: {
                fontSize: "14px",
                fill: "white",
                fontWeight: "500",
              },
            }}
            hideLegend
          >
            <PieCenterLabel>Status</PieCenterLabel>
          </PieChart>
        ) : (
          <PieChart
            series={[
              {
                innerRadius,
                outerRadius: middleRadius,
                data: unitData,
                arcLabel: (item) =>
                  `${item.id} (${item.percentage.toFixed(0)}%)`,
                valueFormatter: ({ value }) =>
                  `${value} out of ${totalCount} (${(
                    (value / totalCount) *
                    100
                  ).toFixed(0)}%)`,
                highlightScope: { fade: "global", highlight: "item" },
                highlighted: { additionalRadius: 2 },
                cornerRadius: 3,
              },
              {
                innerRadius: middleRadius,
                outerRadius: middleRadius + 20,
                data: statusUnitData,
                arcLabel: (item) => {
                  const id = item.id || "";
                  const parts = id.split("-");
                  return `${parts[1]} (${item.percentage.toFixed(0)}%)`;
                },
                arcLabelRadius: 240,
                valueFormatter: ({ value }) =>
                  `${value} out of ${totalCount} (${(
                    (value / totalCount) *
                    100
                  ).toFixed(0)}%)`,
                highlightScope: { fade: "global", highlight: "item" },
                highlighted: { additionalRadius: 2 },
                cornerRadius: 3,
              },
            ]}
            sx={{
              [`& .${pieArcLabelClasses.root}`]: {
                fontSize: "14px",
                fill: "white",
                fontWeight: "500",
              },
            }}
            hideLegend
          >
            <PieCenterLabel>Unit</PieCenterLabel>
          </PieChart>
        )}
      </Box>
    </Box>
  );
}
