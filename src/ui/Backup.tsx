import { Plain } from "../core/plain";
import { lacksInvoices } from "./invoiceBook";
import { download } from "./format";
import { TaskStatus } from "./TaskStatus";
import { useTask } from "./useTask";
import type { Connected } from "./wallet";

type Sealed = Parameters<Connected["session"]["importAccountSealed"]>[0];

async function readBackup(file: File): Promise<Sealed> {
  try {
    return JSON.parse(await file.text()) as Sealed;
  } catch {
    throw new Plain("This file is not a Kuitansi backup.");
  }
}

export function SaveBackup({ wallet }: { wallet: Connected }) {
  const task = useTask();
  return (
    <section className="panel">
      <h2>Back up your invoices</h2>
      <p>Only this browser holds the secrets that collect your payments. If its data is cleared and you have no backup, those payments are lost.</p>
      <form
        action={(form) =>
          void task.run("Sealing the backup", async () => {
            if (await lacksInvoices(wallet)) throw new Plain("You made an invoice in another tab. Load this page again, then back up, so the file holds every invoice.");
            download("kuitansi-backup.json", await wallet.session.exportAccountSealed(String(form.get("passphrase"))));
            return "Backup downloaded. Keep the passphrase somewhere else. Nobody can reset it.";
          })
        }
      >
        <label>
          Passphrase, 12 characters or more
          <input name="passphrase" type="password" required minLength={12} autoComplete="new-password" />
        </label>
        <button className="quiet" disabled={!!task.busy}>
          Download sealed backup
        </button>
      </form>
      <TaskStatus task={task} />
    </section>
  );
}

export function RestoreBackup({ wallet, after }: { wallet: Connected; after: () => Promise<void> }) {
  const task = useTask();
  const restore = (form: FormData) =>
    task.run("Restoring", async () => {
      const sealed = await readBackup(form.get("file") as File);
      await wallet.session.importAccountSealed(sealed, String(form.get("passphrase"))).catch((cause: unknown) => {
        if (cause instanceof Error && /at-rest decryption failed/i.test(cause.message)) throw cause;
        throw new Plain("This backup could not be restored. Check that it is a Kuitansi backup made with this wallet. Nothing here was changed.", { cause });
      });
      void after();
      return "Backup restored.";
    });
  return (
    <section className="panel">
      <h2>Restore a backup</h2>
      <form action={(form) => void restore(form)}>
        <label>
          Backup file
          <input name="file" type="file" accept="application/json" required />
        </label>
        <label>
          Its passphrase
          <input name="passphrase" type="password" required autoComplete="current-password" />
        </label>
        <button className="quiet" disabled={!!task.busy}>
          Restore
        </button>
      </form>
      <TaskStatus task={task} />
    </section>
  );
}
