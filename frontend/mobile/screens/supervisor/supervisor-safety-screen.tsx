import { StyleSheet, Text, View } from "react-native";
import type { CreateIncidentInput } from "@predrive/shared/api";
import { colors } from "@predrive/shared/tokens";
import { AppScreen } from "@/components/ui/app-screen";
import { ScreenHeading } from "@/components/ui/screen-heading";
import { SosEmergencyAction } from "@/components/supervisor/sos-emergency-action";
import { IncidentReportForm } from "@/components/supervisor/incident-report-form";
import { mobilePreDriveApi } from "@/src/lib/mobile-api";

export default function SupervisorSafetyScreen() {
  const serviceAvailable = Boolean(mobilePreDriveApi);

  async function raiseSos(input: { tripId?: string }) {
    if (!mobilePreDriveApi) {
      throw new Error("The secure school connection is not configured.");
    }

    const result = await mobilePreDriveApi.safety.raiseSos(input);
    if (!result.ok) throw new Error(result.error.message);
  }

  async function createIncident(input: CreateIncidentInput) {
    if (!mobilePreDriveApi) {
      throw new Error("The secure school connection is not configured.");
    }

    const result = await mobilePreDriveApi.safety.createIncident(input);
    if (!result.ok) throw new Error(result.error.message);
  }

  return (
    <AppScreen contentStyle={styles.content}>
      <ScreenHeading
        eyebrow="SUPERVISOR"
        title="Safety"
        subtitle="Emergency response and incident records."
      />
      <SosEmergencyAction serviceAvailable={serviceAvailable} onRaise={raiseSos} />
      <View style={styles.section}>
        <Text style={styles.heading}>Incident record</Text>
        <IncidentReportForm
          serviceAvailable={serviceAvailable}
          onSubmit={createIncident}
        />
      </View>
      <Text style={styles.note}>
        If someone is in immediate danger, contact emergency services directly. This
        screen does not replace emergency response.
      </Text>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  content: { gap: 18 },
  section: { gap: 10 },
  heading: { fontSize: 18, fontWeight: "800", color: colors.ink },
  note: { fontSize: 14, lineHeight: 20, color: colors.ink, opacity: 0.68 },
});
