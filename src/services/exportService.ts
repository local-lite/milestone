import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { exportTablesToJson } from "local-lite";
import { Platform, Share } from "react-native";
import type { OAuthProvider } from "../auth";
import { getSyncClient } from "../db";

export interface ExportResult {
  fileName: string;
  rowCount: number;
  tablesCount: number;
  jsonString: string;
}

/**
 * Exports all local SQLite clinical and profile records to a structured JSON string,
 * then triggers a native share/save sheet (mobile) or file download (web).
 */
export async function exportDatabaseToJson(
  userId?: string | null,
  authProvider?: OAuthProvider | "local" | "demo",
): Promise<ExportResult> {
  const client = await getSyncClient(userId, authProvider);
  const jsonString = await exportTablesToJson(client, undefined, {
    pretty: true,
  });

  const parsed = JSON.parse(jsonString) as {
    version: number;
    exportedAt: string;
    tables: Record<string, Record<string, unknown>[]>;
  };

  const tablesCount = Object.keys(parsed.tables || {}).length;
  const rowCount = Object.values(parsed.tables || {}).reduce(
    (sum, rows) => sum + (Array.isArray(rows) ? rows.length : 0),
    0,
  );

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const fileName = `milestone_health_${timestamp}.json`;

  if (Platform.OS === "web") {
    if (typeof document !== "undefined") {
      const blob = new Blob([jsonString], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  } else {
    try {
      const exportFile = new File(Paths.cache, fileName);
      if (!exportFile.exists) {
        exportFile.create({ intermediates: true });
      }
      await exportFile.write(jsonString);

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(exportFile.uri, {
          mimeType: "application/json",
          dialogTitle: "Export Milestone Health Records",
          UTI: "public.json",
        });
      } else {
        await Share.share({
          message: jsonString,
          title: fileName,
        });
      }
    } catch {
      // Fallback to React Native Share API with the raw payload
      await Share.share({
        message: jsonString,
        title: fileName,
      });
    }
  }

  return {
    fileName,
    rowCount,
    tablesCount,
    jsonString,
  };
}
