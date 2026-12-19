import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Alert,
  Box,
  Button,
  MenuItem,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { actions, selectors } from "features";
import { APIResponse, getError } from "features/api/request";
import { TermLabel } from "components/TermLabel";
import { terms } from "components/terms";
import { EndpointAlert } from "components/utils/alerts";
import { HoldingAccount } from "features/holdings/types";
import { CashRow, UploadedDocument } from "features/week/types";
import { activityName, money, pageResults } from "./format";

export type Props = {
  account: HoldingAccount;
  cashRows: CashRow[];
  onRefresh: () => void;
};

const rowSx = {
  display: "flex",
  columnGap: 1,
  rowGap: 1,
  flexWrap: "wrap",
  alignItems: "center",
} as const;

function activityFilesFor(documents: UploadedDocument[]) {
  return documents
    .filter((document) => document.document_type === "activity")
    .slice()
    .sort((left, right) =>
      (right.created_at ?? "").localeCompare(left.created_at ?? ""),
    );
}

function readCsv(
  file: File,
  setName: (name: string) => void,
  setContent: (content: string) => void,
) {
  setName(file.name);
  void file.text().then(setContent);
}

export const AccountCard: React.FC<Props> = ({
  account,
  cashRows,
  onRefresh,
}) => {
  const dispatch = useDispatch();
  const [totals, setTotals] = useState<Record<string, string>>({});
  const [chosenId, setChosenId] = useState("");
  const [replaceName, setReplaceName] = useState("");
  const [replaceContent, setReplaceContent] = useState("");
  const [newName, setNewName] = useState("");
  const [newContent, setNewContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const documentRequest = useMemo(
    () => ({ page: 1, holdingAccount: account.id }),
    [account.id],
  );
  const documentsPage = useSelector(selectors.week.documents(documentRequest));
  const loadedDocuments = useRef(documentsPage);
  if (documentsPage.isFilled && documentsPage.success) {
    loadedDocuments.current = documentsPage;
  }
  const activityPage =
    documentsPage.isFilled && documentsPage.success
      ? documentsPage
      : loadedDocuments.current.isFilled && loadedDocuments.current.success
        ? loadedDocuments.current
        : documentsPage;
  const upload = useSelector(selectors.week.uploadDocument(account.id));
  const parsed = useSelector(selectors.week.parsePositions(account.id));
  const activityFiles = activityFilesFor(
    pageResults<UploadedDocument>(activityPage),
  );
  const selected =
    activityFiles.find((file) => file.id === chosenId) ?? activityFiles[0];
  const replaced = useSelector(
    selectors.week.updateDocument(selected?.id ?? "none"),
  );

  useEffect(() => {
    const next: Record<string, string> = {};
    for (const row of cashRows) {
      next[row.id] = row.total;
    }
    setTotals(next);
  }, [cashRows]);

  useEffect(() => {
    dispatch(actions.week.documents.list.fetchPage(documentRequest));
  }, [dispatch, documentRequest]);

  const handledUpload = useRef<typeof upload | undefined>(undefined);
  useEffect(() => {
    if (
      !upload.isFilled ||
      !upload.success ||
      handledUpload.current === upload
    ) {
      return;
    }
    handledUpload.current = upload;
    setNewName("");
    setNewContent("");
    if (upload.data?.id) {
      setChosenId(upload.data.id);
    }
    dispatch(actions.week.documents.list.fetchPage(documentRequest));
  }, [upload, dispatch, documentRequest]);

  const handledReplace = useRef<typeof replaced | undefined>(undefined);
  useEffect(() => {
    if (
      !replaced.isFilled ||
      !replaced.success ||
      handledReplace.current === replaced
    ) {
      return;
    }
    handledReplace.current = replaced;
    setReplaceName("");
    setReplaceContent("");
    dispatch(actions.week.documents.list.fetchPage(documentRequest));
  }, [replaced, dispatch, documentRequest]);

  const readingFile =
    (replaceName !== "" && replaceContent === "") ||
    (newName !== "" && newContent === "");

  const saveAndParse = () => {
    setSaveError("");
    const cashJobs = cashRows.map((row) => ({
      id: row.id,
      total: totals[row.id] ?? row.total,
    }));
    const replacing = Boolean(selected && replaceName && replaceContent);
    const adding = Boolean(newName && newContent);
    let pending = cashJobs.length + (replacing ? 1 : 0) + (adding ? 1 : 0);
    if (pending === 0) {
      dispatch(actions.week.parsePositions.request({ id: account.id }));
      return;
    }

    setSaving(true);
    let cashFailed = false;
    let documentsFailed = false;
    const settled = () => {
      pending -= 1;
      if (pending > 0) {
        return;
      }
      setSaving(false);
      if (cashJobs.length > 0 && !cashFailed) {
        onRefresh();
      }
      if (!documentsFailed) {
        dispatch(actions.week.parsePositions.request({ id: account.id }));
      }
    };
    const cashSaved = (response: APIResponse) => {
      if (!response.success) {
        cashFailed = true;
        const detail = response.data ? getError(response.data) : undefined;
        setSaveError(detail ?? "Could not save cash.");
      }
      settled();
    };
    const documentSaved = (response: APIResponse) => {
      if (!response.success) {
        documentsFailed = true;
      }
      settled();
    };

    for (const job of cashJobs) {
      dispatch(
        actions.week.updateCash.request({ ...job, callback: cashSaved }),
      );
    }
    if (replacing && selected) {
      dispatch(
        actions.week.updateDocument.request({
          id: selected.id,
          filename: replaceName,
          content: replaceContent,
          callback: documentSaved,
        }),
      );
    }
    if (adding) {
      dispatch(
        actions.week.uploadDocument.request({
          holdingAccountId: account.id,
          filename: newName,
          content: newContent,
          callback: documentSaved,
        }),
      );
    }
  };

  return (
    <Box
      sx={{
        border: "1px solid grey",
        borderRadius: "8px",
        px: { xs: 1, sm: 2 },
        py: 2,
        minWidth: 0,
        display: "flex",
        flexDirection: "column",
        rowGap: 1,
      }}
    >
      <Typography variant="h6">{account.name}</Typography>
      <Typography variant="body2">
        <TermLabel hint={terms.cash.hint}>{terms.cash.label}</TermLabel> on the
        account: {money(account.available_cash)}
      </Typography>
      {cashRows.map((row) => (
        <TextField
          key={row.id}
          label={row.name}
          size="small"
          value={totals[row.id] ?? row.total}
          onChange={(event) =>
            setTotals({ ...totals, [row.id]: event.target.value })
          }
          slotProps={{ htmlInput: { inputMode: "decimal" } }}
          sx={{ maxWidth: 280 }}
        />
      ))}
      {!activityPage.isFilled ? (
        <Typography variant="body2">Loading activity files…</Typography>
      ) : activityFiles.length === 0 ? (
        <Typography variant="body2">No activity files yet.</Typography>
      ) : (
        <TextField
          select
          label="Activity file"
          size="small"
          value={selected?.id ?? ""}
          onChange={(event) => setChosenId(event.target.value)}
          sx={{
            minWidth: 0,
            width: { xs: "100%", sm: 280 },
            maxWidth: { xs: "100%", sm: 480 },
          }}
        >
          {activityFiles.map((file) => (
            <MenuItem key={file.id} value={file.id}>
              {activityName(file.document)}
            </MenuItem>
          ))}
        </TextField>
      )}
      {selected && (
        <Box sx={rowSx}>
          <Button variant="outlined" component="label">
            Choose CSV
            <input
              key={replaceName || "replace"}
              hidden
              type="file"
              accept=".csv,text/csv"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  readCsv(file, setReplaceName, setReplaceContent);
                }
              }}
            />
          </Button>
          <Typography variant="body2">
            {replaceName || "No file chosen"}
          </Typography>
        </Box>
      )}
      <Box sx={rowSx}>
        <Button variant="outlined" component="label">
          Add activity file
          <input
            key={newName || "add"}
            hidden
            type="file"
            accept=".csv,text/csv"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                readCsv(file, setNewName, setNewContent);
              }
            }}
          />
        </Button>
        <Typography variant="body2">{newName || "No file chosen"}</Typography>
      </Box>
      <Tooltip
        title="Save the cash balances, then read the activity file and update the shares this account holds."
        arrow
        enterTouchDelay={0}
        leaveTouchDelay={5000}
      >
        <Box component="span" sx={{ alignSelf: "flex-start" }}>
          <Button
            variant="contained"
            disabled={saving || readingFile}
            onClick={saveAndParse}
          >
            Save and parse positions
          </Button>
        </Box>
      </Tooltip>
      {saveError ? <Alert severity="error">{saveError}</Alert> : null}
      <EndpointAlert
        endpoint={upload}
        successMessage="Activity file added."
        showSuccess
      />
      <EndpointAlert
        endpoint={replaced}
        successMessage="Activity file updated."
        showSuccess
      />
      <EndpointAlert
        endpoint={parsed}
        successMessage="Position parse queued."
        showSuccess
      />
    </Box>
  );
};
