import type { DeploymentDecision, TtalkakReport } from "@ttalkak/report-schema";

export type StoredReport = {
  id: string;
  projectName: string;
  generatedAt: string;
  decision: DeploymentDecision;
  findingCount: number;
  report: TtalkakReport;
};

const databaseName = "ttalkak-v1";
const storeName = "reports";

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(databaseName, 1);

    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(storeName)) {
        database.createObjectStore(storeName, { keyPath: "id" });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function toStoredReport(report: TtalkakReport): StoredReport {
  return {
    id: `${report.project.name}-${report.generatedAt}`,
    projectName: report.project.name,
    generatedAt: report.generatedAt,
    decision: report.decision,
    findingCount: report.findings.length,
    report
  };
}

export async function loadStoredReports(): Promise<StoredReport[]> {
  if (typeof window === "undefined") {
    return [];
  }

  const database = await openDatabase();

  return await new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, "readonly");
    const store = transaction.objectStore(storeName);
    const request = store.getAll();

    request.onsuccess = () => {
      resolve(
        (request.result as StoredReport[]).sort((a, b) =>
          b.generatedAt.localeCompare(a.generatedAt)
        )
      );
    };
    request.onerror = () => reject(request.error);
  });
}

export async function saveStoredReport(report: TtalkakReport): Promise<StoredReport[]> {
  const database = await openDatabase();
  const storedReport = toStoredReport(report);

  await new Promise<void>((resolve, reject) => {
    const transaction = database.transaction(storeName, "readwrite");
    const store = transaction.objectStore(storeName);
    store.put(storedReport);

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });

  return loadStoredReports();
}
