const STORAGE_KEY = "local_exam_grading_app_v3_dynamic";
const SETTINGS_KEY = "local_exam_grading_settings_v3_dynamic";
const LEGACY_RECORDS_KEY = "local_exam_grading_app_v2";
const LEGACY_SETTINGS_KEY = "local_exam_grading_settings_v2";
const DEFAULT_GRADES = ["6", "7", "8", "9", "10", "11", "12"];
const DEFAULT_SKILL_ID = "skill_reading";

const state = {
    data: {
        schools: [],
        records: {},
    },
    selectedSchoolId: "",
    selectedGrade: "",
    selectedClass: "",
    selectedSkillId: DEFAULT_SKILL_ID,
    selectedTestId: "",
    selectedSemester: "I",
    scoreViewMode: "test",
    scoreViewSemester: "I",
    scoreSheetTestId: "",
    editingId: null,
    sortMode: "given",
    searchText: "",
    storageAvailable: true,
};

const collator = new Intl.Collator("vi-VN", {
    sensitivity: "base",
    ignorePunctuation: true,
    numeric: true,
});

const elements = {
    schoolSelect: document.getElementById("schoolSelect"),
    gradeSelect: document.getElementById("gradeSelect"),
    classSelect: document.getElementById("classSelect"),
    skillSelect: document.getElementById("skillSelect"),
    addSchoolBtn: document.getElementById("addSchoolBtn"),
    deleteSchoolBtn: document.getElementById("deleteSchoolBtn"),
    addClassBtn: document.getElementById("addClassBtn"),
    deleteClassBtn: document.getElementById("deleteClassBtn"),
    addGradeBtn: document.getElementById("addGradeBtn"),
    editGradeBtn: document.getElementById("editGradeBtn"),
    deleteGradeBtn: document.getElementById("deleteGradeBtn"),
    addSkillBtn: document.getElementById("addSkillBtn"),
    deleteSkillBtn: document.getElementById("deleteSkillBtn"),
    addPartBtn: document.getElementById("addPartBtn"),
    partsConfigList: document.getElementById("partsConfigList"),
    partScoreList: document.getElementById("partScoreList"),
    studentName: document.getElementById("studentName"),
    totalScore: document.getElementById("totalScore"),
    scoreForm: document.getElementById("scoreForm"),
    saveBtn: document.getElementById("saveBtn"),
    resetFormBtn: document.getElementById("resetFormBtn"),
    clearSkillBtn: document.getElementById("clearSkillBtn"),
    examDateInput: document.getElementById("examDateInput"),
    scoreCoefficientInput: document.getElementById("scoreCoefficientInput"),
    absentCheckbox: document.getElementById("absentCheckbox"),
    makeupCheckbox: document.getElementById("makeupCheckbox"),
    addRosterStudentBtn: document.getElementById("addRosterStudentBtn"),
    importRosterBtn: document.getElementById("importRosterBtn"),
    importRosterExcelInput: document.getElementById("importRosterExcelInput"),
    rosterList: document.getElementById("rosterList"),
    clearRosterBtn: document.getElementById("clearRosterBtn"),
    rosterMeta: document.getElementById("rosterMeta"),
    saveAllRosterScoresBtn: document.getElementById("saveAllRosterScoresBtn"),
    excelDropZone: document.getElementById("excelDropZone"),
    scoreViewModeSelect: document.getElementById("scoreViewModeSelect"),
    scoreViewSemesterSelect: document.getElementById("scoreViewSemesterSelect"),
    scoreSheetSelect: document.getElementById("scoreSheetSelect"),
    exportModeSelect: document.getElementById("exportModeSelect"),
    exportExcelBtn: document.getElementById("exportExcelBtn"),
    importExcelInput: document.getElementById("importExcelInput"),
    scoreTableHead: document.getElementById("scoreTableHead"),
    scoreTableBody: document.getElementById("scoreTableBody"),
    currentClassLabel: document.getElementById("currentClassLabel"),
    currentConfigLabel: document.getElementById("currentConfigLabel"),
    studentCount: document.getElementById("studentCount"),
    averageScore: document.getElementById("averageScore"),
    highestScore: document.getElementById("highestScore"),
    lowestScore: document.getElementById("lowestScore"),
    sortModeSelect: document.getElementById("sortModeSelect"),
    searchInput: document.getElementById("searchInput"),
    toast: document.getElementById("toast"),
    storageHint: document.getElementById("storageHint"),
    testSelect: document.getElementById("testSelect"),
    semesterSelect: document.getElementById("semesterSelect"),
    addTestBtn: document.getElementById("addTestBtn"),
    editTestBtn: document.getElementById("editTestBtn"),
    deleteTestBtn: document.getElementById("deleteTestBtn"),
    selectedTestMeta: document.getElementById("selectedTestMeta"),
    openRestoreCenterBtn: document.getElementById("openRestoreCenterBtn"),
    restoreModal: document.getElementById("restoreModal"),
    closeRestoreCenterBtn: document.getElementById("closeRestoreCenterBtn"),
    createManualBackupBtn: document.getElementById("createManualBackupBtn"),
    refreshRestoreCenterBtn: document.getElementById("refreshRestoreCenterBtn"),
    selectVisibleTrashBtn: document.getElementById("selectVisibleTrashBtn"),
    clearTrashSelectionBtn: document.getElementById("clearTrashSelectionBtn"),
    restoreSelectedTrashBtn: document.getElementById("restoreSelectedTrashBtn"),
    restoreSearchInput: document.getElementById("restoreSearchInput"),
    restoreTypeFilter: document.getElementById("restoreTypeFilter"),
    trashTableBody: document.getElementById("trashTableBody"),
    trashCountBadge: document.getElementById("trashCountBadge"),
    backupList: document.getElementById("backupList"),
    backupCountBadge: document.getElementById("backupCountBadge"),
    restoreDataInfo: document.getElementById("restoreDataInfo"),
};

const SEMESTER_LABELS = {
    I: "Học kỳ I",
    II: "Học kỳ II",
};

function createId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function makeDefaultSkill(name = "Kỹ năng mới") {
    const normalizedName = normalizeName(name) || "Kỹ năng mới";
    const safePrefix = removeVietnameseTones(normalizedName).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "skill";

    return {
        id: createId(`skill_${safePrefix}`),
        name: normalizedName,
        parts: [],
    };
}


function makeTest(name = "Bài kiểm tra 1", semester = getSelectedSemester(), options = {}) {
    return {
        id: createId("test"),
        name: normalizeName(name) || "Bài kiểm tra 1",
        semester: SEMESTER_LABELS[semester] ? semester : getSelectedSemester(),
        examDate: normalizeDateValue(options.examDate || ""),
        coefficient: normalizeCoefficient(options.coefficient ?? 1),
    };
}

function getTestLabel(test) {
    return test?.name || "";
}

function getSelectedSemester() {
    return SEMESTER_LABELS[state.selectedSemester] ? state.selectedSemester : "I";
}

function normalizeSemester(value, fallback = "I") {
    return SEMESTER_LABELS[value] ? value : fallback;
}

function normalizeDateValue(value) {
    if (value === null || value === undefined) return "";
    const raw = String(value).trim();
    if (!raw) return "";

    const isoMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (isoMatch) return raw;

    const vnMatch = raw.match(/^(\d{1,2})[\/. -](\d{1,2})[\/. -](\d{4})$/);
    if (vnMatch) {
        const day = vnMatch[1].padStart(2, "0");
        const month = vnMatch[2].padStart(2, "0");
        return `${vnMatch[3]}-${month}-${day}`;
    }

    // Excel often stores dates as serial numbers. Convert common Excel serial values
    // to ISO yyyy-mm-dd so imported files do not show wrong dates.
    const serial = Number(raw.replace(",", "."));
    if (Number.isFinite(serial) && serial >= 20000 && serial <= 80000) {
        const excelEpoch = Date.UTC(1899, 11, 30);
        const date = new Date(excelEpoch + Math.round(serial) * 86400000);
        return date.toISOString().slice(0, 10);
    }

    const date = new Date(raw);
    if (!Number.isNaN(date.getTime())) {
        return date.toISOString().slice(0, 10);
    }
    return raw;
}


function formatDateForDisplay(value) {
    const normalized = normalizeDateValue(value);
    const match = normalized.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!match) return normalized || "";
    return `${match[3]}/${match[2]}/${match[1]}`;
}

function normalizeCoefficient(value) {
    const num = Number(String(value ?? "").replace(",", "."));
    if (!Number.isFinite(num) || num <= 0) return 1;
    return Number(num.toFixed(2));
}

function testBelongsToSemester(test, semester = getSelectedSemester()) {
    return normalizeSemester(test?.semester, "I") === normalizeSemester(semester, "I");
}

function getTestsForSemester(config, semester = getSelectedSemester()) {
    if (!config || !Array.isArray(config.tests)) return [];
    return config.tests
        .filter((test) => testBelongsToSemester(test, semester))
        .sort((a, b) => collator.compare(a.name, b.name));
}

function skillBelongsToTest(skill, test = getSelectedTest(), semester = getSelectedSemester()) {
    if (!skill || !test) return false;
    const skillSemester = normalizeSemester(skill.semester, normalizeSemester(test.semester, semester));
    const sameSemester = skillSemester === normalizeSemester(semester, "I");
    const sameTest = skill.testId === test.id || (
        !skill.testId && getSearchableText(skill.testName || "") === getSearchableText(test.name || "")
    );
    return sameSemester && sameTest;
}

function getSkillsForTest(config, test = getSelectedTest(), semester = getSelectedSemester()) {
    if (!config || !test || !Array.isArray(config.skills)) return [];
    return config.skills
        .filter((skill) => skillBelongsToTest(skill, test, semester))
        .sort((a, b) => collator.compare(a.name, b.name));
}

function assignSkillToTest(skill, test, semester = getSelectedSemester()) {
    if (!skill || !test) return skill;
    skill.testId = test.id;
    skill.testName = test.name;
    skill.semester = normalizeSemester(test.semester, semester);
    return skill;
}

function testsHaveSameNameAndSemester(a, name, semester) {
    return getSearchableText(a?.name || "") === getSearchableText(name || "") &&
        normalizeSemester(a?.semester, "I") === normalizeSemester(semester, "I");
}

function normalizeGradeInput(value) {
    const cleaned = removeVietnameseTones(String(value || ""))
        .toLowerCase()
        .replace(/khoi/g, "")
        .replace(/grade/g, "")
        .trim();
    const match = cleaned.match(/\d+/);
    return match ? String(Number(match[0])) : "";
}

function compareGrades(a, b) {
    const numA = Number(a);
    const numB = Number(b);
    if (Number.isFinite(numA) && Number.isFinite(numB) && numA !== numB) {
        return numA - numB;
    }
    return collator.compare(String(a), String(b));
}

function getGradeLabel(grade) {
    return grade ? `Khối ${grade}` : "Chưa có khối";
}

function parseGradeList(input) {
    const tokens = String(input || "").split(/[,;\s]+/);
    const seen = new Set();
    const grades = [];

    tokens.forEach((token) => {
        const grade = normalizeGradeInput(token);
        if (!grade || seen.has(grade)) return;
        seen.add(grade);
        grades.push(grade);
    });

    return grades.sort(compareGrades);
}

function makeGradesObject(grades) {
    return grades.reduce((acc, grade) => {
        acc[grade] = [];
        return acc;
    }, {});
}

function getSchoolGradeKeys(school) {
    if (!school || !school.grades || typeof school.grades !== "object") return [];
    return Object.keys(school.grades).sort(compareGrades);
}

function ensureSchoolGradeStructure(school) {
    if (!school.grades || typeof school.grades !== "object") {
        school.grades = {};
    }

    Object.keys(school.grades).forEach((grade) => {
        if (!Array.isArray(school.grades[grade])) {
            school.grades[grade] = [];
        }
    });

    if (!school.classConfigs || typeof school.classConfigs !== "object") {
        school.classConfigs = {};
    }
}


function makeDefaultData() {
    return {
        schools: [],
        records: {},
    };
}

function formatScore(value) {
    const num = Number(value || 0);
    if (!Number.isFinite(num)) return "0";
    return num.toLocaleString("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    });
}

function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
        elements.toast.classList.remove("show");
    }, 2300);
}

function normalizeName(name) {
    return String(name || "").replace(/\s+/g, " ").trim();
}

function removeVietnameseTones(text) {
    return String(text || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D");
}

function getSearchableText(value) {
    return removeVietnameseTones(normalizeName(value)).toLowerCase();
}

function escapeHtml(text) {
    return String(text ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function safeGetLocalStorage() {
    try {
        const testKey = "__grade_app_test__";
        localStorage.setItem(testKey, "1");
        localStorage.removeItem(testKey);
        return localStorage;
    } catch (error) {
        state.storageAvailable = false;
        return null;
    }
}

const storage = safeGetLocalStorage();

const IS_LOCAL_HOST = ["127.0.0.1", "localhost"].includes(window.location.hostname);
const LOCAL_SERVER_BASE = IS_LOCAL_HOST ? "" : "http://127.0.0.1:3000";
const SAVE_DEBOUNCE_MS = 120;
const DRAFT_DEBOUNCE_MS = 500;

let saveTimer = null;
let draftTimer = null;
let lastSaveStatus = "";
let restoreCenterTrashItems = [];
let restoreCenterBackups = [];

function getCurrentSettingsSnapshot() {
    return {
        selectedSchoolId: state.selectedSchoolId,
        selectedGrade: state.selectedGrade,
        selectedClass: state.selectedClass,
        selectedSkillId: state.selectedSkillId,
        selectedTestId: state.selectedTestId,
        selectedSemester: state.selectedSemester,
        scoreViewMode: state.scoreViewMode,
        scoreViewSemester: state.scoreViewSemester,
        scoreSheetTestId: state.scoreSheetTestId,
        sortMode: state.sortMode,
    };
}

async function apiRequest(path, options = {}) {
    const response = await fetch(`${LOCAL_SERVER_BASE}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(options.headers || {}),
        },
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload.ok === false) {
        throw new Error(payload.error || `API error: ${response.status}`);
    }
    return payload;
}

async function saveStateNow(reason = "autosave") {
    try {
        const payload = {
            data: state.data,
            settings: getCurrentSettingsSnapshot(),
            reason,
        };
        const result = await apiRequest("/api/state", {
            method: "POST",
            body: JSON.stringify(payload),
        });
        lastSaveStatus = result.savedAt || new Date().toISOString();
        updateStorageHint();
        return true;
    } catch (error) {
        console.error(error);
        if (storage) {
            storage.setItem(STORAGE_KEY, JSON.stringify(state.data));
            storage.setItem(SETTINGS_KEY, JSON.stringify(getCurrentSettingsSnapshot()));
        }
        state.storageAvailable = false;
        updateStorageHint("Không kết nối được SQLite Server. Đang lưu tạm trong trình duyệt.");
        return false;
    }
}

function scheduleSaveState(reason = "autosave") {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => saveStateNow(reason), SAVE_DEBOUNCE_MS);
}

async function flushPendingSave(reason = "flush") {
    if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
    }
    return saveStateNow(reason);
}

function updateStorageHint(extraMessage = "") {
    if (!elements.storageHint) return;
    if (extraMessage) {
        elements.storageHint.textContent = extraMessage;
        return;
    }
    if (state.storageAvailable) {
        const savedText = lastSaveStatus ? ` · Lưu lần cuối: ${formatDateTime(lastSaveStatus)}` : "";
        elements.storageHint.textContent = `SQLite Server: dữ liệu dùng chung trong máy${savedText}`;
    } else {
        elements.storageHint.textContent = "Đang dùng localStorage tạm thời. Hãy chạy Start-Grading-App.bat hoặc node script.js để lưu vào SQLite trên máy.";
    }
}

function formatDateTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleString("vi-VN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function buildCurrentDraft() {
    return {
        context: getCurrentSettingsSnapshot(),
        editingId: state.editingId,
        studentName: elements.studentName?.value || "",
        examDate: getDateInputValue(),
        isAbsent: getAbsentValue(),
        makeupDone: getMakeupValue(),
        answers: getCurrentFormAnswers(),
        totalText: elements.totalScore?.textContent || "0",
    };
}

async function saveDraftNow() {
    if (!state.storageAvailable) return;
    const draft = buildCurrentDraft();
    if (!draft.studentName && !Object.values(draft.answers || {}).some((value) => String(value || "").trim() !== "")) return;
    try {
        await apiRequest("/api/draft", {
            method: "POST",
            body: JSON.stringify({ draft }),
        });
    } catch (error) {
        console.warn("Cannot save draft", error.message);
    }
}

function scheduleDraftSave() {
    clearTimeout(draftTimer);
    draftTimer = setTimeout(saveDraftNow, DRAFT_DEBOUNCE_MS);
}

async function clearDraft() {
    clearTimeout(draftTimer);
    draftTimer = null;
    if (!state.storageAvailable) return;
    try {
        await apiRequest("/api/draft", { method: "DELETE" });
    } catch (error) {
        console.warn("Cannot clear draft", error.message);
    }
}

async function restoreDraftIfAvailable() {
    if (!state.storageAvailable) return;
    try {
        const result = await apiRequest("/api/draft");
        const draft = result.draft;
        if (!draft || !draft.studentName && !Object.values(draft.answers || {}).some((value) => String(value || "").trim() !== "")) return;
        const ok = window.confirm(
            `Phát hiện dữ liệu đang nhập chưa lưu (${formatDateTime(draft.savedAt)}).\nBạn có muốn khôi phục bản nháp này không?`
        );
        if (!ok) return;

        if (draft.context) {
            state.selectedSchoolId = draft.context.selectedSchoolId || state.selectedSchoolId;
            state.selectedGrade = draft.context.selectedGrade || state.selectedGrade;
            state.selectedClass = draft.context.selectedClass || state.selectedClass;
            state.selectedSkillId = draft.context.selectedSkillId || state.selectedSkillId;
            state.selectedTestId = draft.context.selectedTestId || state.selectedTestId;
            state.selectedSemester = draft.context.selectedSemester || state.selectedSemester;
            ensureValidSelection();
            renderAll();
        }
        state.editingId = draft.editingId || null;
        elements.studentName.value = draft.studentName || "";
        setFormStatusFields({ examDate: draft.examDate || "", isAbsent: draft.isAbsent, makeupDone: draft.makeupDone });
        renderPartScoreInputs(draft.answers || {});
        elements.saveBtn.textContent = state.editingId ? "Cập nhật học sinh" : "Lưu học sinh";
        showToast("Đã khôi phục dữ liệu nháp.");
    } catch (error) {
        console.warn("Cannot load draft", error.message);
    }
}

function createTrashId(prefix = "trash") {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function getContextText(context = {}) {
    return [
        context.schoolName,
        context.grade ? getGradeLabel(context.grade) : "",
        context.className ? `Lớp ${context.className}` : "",
        context.skillName,
        context.semester ? (SEMESTER_LABELS[context.semester] || context.semester) : "",
        context.testName,
    ].filter(Boolean).join(" · ");
}

function buildRecordTrashItem(record, recordKey, reason = "Xóa điểm học sinh") {
    return {
        trashId: createTrashId("record"),
        entityType: "student-record",
        deletedAt: new Date().toISOString(),
        reason,
        context: {
            schoolId: record.schoolId,
            schoolName: record.schoolName,
            grade: record.grade,
            className: record.className,
            skillId: record.skillId,
            skillName: record.skillName,
            semester: record.semester,
            testId: record.testId,
            testName: record.testName,
            fullName: record.fullName,
            total: record.total,
        },
        payload: {
            recordKey,
            record: JSON.parse(JSON.stringify(record)),
        },
    };
}

function buildMetadataTrashItem(entityType, context, payload, reason) {
    return {
        trashId: createTrashId("meta"),
        entityType,
        deletedAt: new Date().toISOString(),
        reason,
        context,
        payload,
    };
}

async function addTrashItems(items) {
    if (!items.length || !state.storageAvailable) return;
    try {
        await apiRequest("/api/trash/add", {
            method: "POST",
            body: JSON.stringify({ items }),
        });
    } catch (error) {
        console.error(error);
        showToast("Không lưu được dữ liệu vào thùng rác. Hãy kiểm tra SQLite Server.");
    }
}

function ensureRestoreSchool(context) {
    let school = state.data.schools.find((item) => item.id === context.schoolId);
    if (!school) {
        school = state.data.schools.find((item) => getSearchableText(item.name) === getSearchableText(context.schoolName));
    }
    if (!school) {
        school = {
            id: context.schoolId || createId("school"),
            name: context.schoolName || "Trường khôi phục",
            grades: {},
            classConfigs: {},
        };
        state.data.schools.push(school);
    }
    ensureSchoolGradeStructure(school);
    return school;
}

function restoreRecordTrashItem(item) {
    const record = item?.payload?.record;
    const context = item?.context || {};
    if (!record) return false;

    const school = ensureRestoreSchool(context);
    const grade = context.grade || record.grade || "6";
    const className = context.className || record.className || `${grade}A`;
    if (!school.grades[grade]) school.grades[grade] = [];
    if (!school.grades[grade].some((name) => getSearchableText(name) === getSearchableText(className))) {
        school.grades[grade].push(className);
        school.grades[grade].sort((a, b) => collator.compare(a, b));
    }

    const config = ensureClassConfigForSchool(school, grade, className);
    const semester = normalizeSemester(record.semester || context.semester, "I");
    let test = config.tests.find((item) => item.id === record.testId && testBelongsToSemester(item, semester));
    if (!test) test = config.tests.find((item) => testsHaveSameNameAndSemester(item, record.testName || context.testName || "Bài khôi phục", semester));
    if (!test) {
        test = makeTest(record.testName || context.testName || "Bài khôi phục", semester);
        if (record.testId && !config.tests.some((item) => item.id === record.testId)) test.id = record.testId;
        config.tests.push(test);
        config.tests.sort((a, b) => collator.compare(a.name, b.name));
    }

    let skill = config.skills.find((item) => item.id === record.skillId && skillBelongsToTest(item, test, semester));
    if (!skill) skill = config.skills.find((item) =>
        getSearchableText(item.name) === getSearchableText(record.skillName) && skillBelongsToTest(item, test, semester)
    );
    if (!skill) {
        skill = assignSkillToTest({
            id: record.skillId || createId("skill_restore"),
            name: record.skillName || "Restored Skill",
            parts: [],
        }, test, semester);
        Object.keys(record.scores || record.answers || {}).forEach((partId, index) => {
            skill.parts.push({ id: partId, label: `Part ${index + 1}`, maxQuestions: 1, maxPoints: Number(record.scores?.[partId] || 1) || 1 });
        });
        if (!skill.parts.length) skill.parts.push({ id: createId("part"), label: "Part 1", maxQuestions: 1, maxPoints: Number(record.total || 1) || 1 });
        config.skills.push(skill);
    }
    assignSkillToTest(skill, test, semester);

    const restoredRecord = {
        ...record,
        schoolId: school.id,
        schoolName: school.name,
        grade,
        className,
        skillId: skill.id,
        skillName: skill.name,
        testId: test.id,
        testName: test.name,
        semester: test.semester,
        restoredAt: new Date().toISOString(),
    };

    const classKey = getClassKey(school.id, grade, className);
    const recordKey = getRecordKey(classKey, skill.id);
    if (!Array.isArray(state.data.records[recordKey])) state.data.records[recordKey] = [];
    const bucket = state.data.records[recordKey];
    const duplicateIndex = bucket.findIndex((existing) =>
        getSearchableText(existing.fullName) === getSearchableText(restoredRecord.fullName) &&
        String(existing.semester || "I") === String(restoredRecord.semester || "I") &&
        (existing.testId === restoredRecord.testId || getSearchableText(existing.testName) === getSearchableText(restoredRecord.testName))
    );

    if (duplicateIndex !== -1) bucket[duplicateIndex] = { ...bucket[duplicateIndex], ...restoredRecord };
    else bucket.push(restoredRecord);

    state.selectedSchoolId = school.id;
    state.selectedGrade = grade;
    state.selectedClass = className;
    state.selectedSkillId = skill.id;
    state.selectedTestId = test.id;
    state.selectedSemester = restoredRecord.semester || "I";
    return true;
}

function restoreMetadataTrashItem(item) {
    const payload = item?.payload || {};
    const context = item?.context || {};
    if (item.entityType === "class-metadata") {
        const school = ensureRestoreSchool(context);
        const grade = context.grade || payload.grade || "6";
        const className = context.className || payload.className || `${grade}A`;
        if (!school.grades[grade]) school.grades[grade] = [];
        if (!school.grades[grade].includes(className)) school.grades[grade].push(className);
        ensureClassConfigForSchool(school, grade, className);
        return true;
    }
    if (item.entityType === "test-metadata") {
        const school = ensureRestoreSchool(context);
        const grade = context.grade || "6";
        const className = context.className || `${grade}A`;
        if (!school.grades[grade]) school.grades[grade] = [];
        if (!school.grades[grade].includes(className)) school.grades[grade].push(className);
        const config = ensureClassConfigForSchool(school, grade, className);
        const sourceTest = payload.test || { id: context.testId || createId("test"), name: context.testName || "Bài khôi phục", semester: context.semester || "I" };
        const semester = normalizeSemester(sourceTest.semester || context.semester, "I");
        let test = config.tests.find((item) => item.id === sourceTest.id && testBelongsToSemester(item, semester));
        if (!test) test = config.tests.find((item) => testsHaveSameNameAndSemester(item, sourceTest.name, semester));
        if (!test) {
            test = { ...sourceTest, semester };
            config.tests.push(test);
            config.tests.sort((a, b) => collator.compare(a.name, b.name));
        }
        (payload.skills || []).forEach((skill) => {
            if (!config.skills.some((item) => item.id === skill.id && item.testId === test.id)) {
                config.skills.push(assignSkillToTest(skill, test, semester));
            }
        });
        return true;
    }
    return false;
}


function getClassKey(schoolId, grade, className) {
    return `${schoolId}::${grade}::${className}`;
}

function getRecordKey(classKey, skillId) {
    return `${classKey}::${skillId}`;
}

function getSelectedSchool() {
    return state.data.schools.find((school) => school.id === state.selectedSchoolId) || null;
}

function getSelectedClassKey() {
    if (!state.selectedSchoolId || !state.selectedGrade || !state.selectedClass) return "";
    return getClassKey(state.selectedSchoolId, state.selectedGrade, state.selectedClass);
}

function getSelectedRecordKey() {
    const classKey = getSelectedClassKey();
    if (!classKey || !state.selectedSkillId) return "";
    return getRecordKey(classKey, state.selectedSkillId);
}

function ensureClassConfigForSchool(school, grade, className) {
    if (!school.classConfigs || typeof school.classConfigs !== "object") {
        school.classConfigs = {};
    }

    const classKey = getClassKey(school.id, grade, className);
    if (!school.classConfigs[classKey]) {
        school.classConfigs[classKey] = {
            skills: [],
            tests: [],
        };
    }

    const config = school.classConfigs[classKey];
    if (!Array.isArray(config.tests)) {
        config.tests = [];
    }

    if (!Array.isArray(config.skills)) {
        config.skills = [];
    }

    if (!Array.isArray(config.students)) {
        config.students = [];
    }

    config.skills.forEach((skill) => {
        if (!Array.isArray(skill.parts)) {
            skill.parts = [];
        }
    });

    return config;
}

function getSelectedClassConfig() {
    const school = getSelectedSchool();
    if (!school || !state.selectedGrade || !state.selectedClass) return null;
    return ensureClassConfigForSchool(school, state.selectedGrade, state.selectedClass);
}

function getCurrentRoster() {
    const config = getSelectedClassConfig();
    if (!config) return [];
    if (!Array.isArray(config.students)) config.students = [];
    return config.students;
}

function sortRosterStudents(students) {
    return [...(students || [])].sort((a, b) => compareStudentsFactory("given")(
        { fullName: a.fullName || a.name || "" },
        { fullName: b.fullName || b.name || "" }
    ));
}

function rosterHasStudents() {
    return getCurrentRoster().length > 0;
}

function ensureRosterStudent(config, fullName) {
    if (!config || !normalizeName(fullName)) return null;
    if (!Array.isArray(config.students)) config.students = [];
    const safeName = normalizeName(fullName);
    let student = config.students.find((item) => getSearchableText(item.fullName || item.name) === getSearchableText(safeName));
    if (!student) {
        student = {
            id: createId("roster_student"),
            fullName: safeName,
            active: true,
            createdAt: new Date().toISOString(),
        };
        config.students.push(student);
        config.students = sortRosterStudents(config.students);
    } else if (!student.fullName && student.name) {
        student.fullName = normalizeName(student.name);
    }
    return student;
}

function syncCurrentRecordsToRoster() {
    const config = getSelectedClassConfig();
    if (!config) return;
    getCurrentRecordsRaw().forEach((record) => {
        if (normalizeName(record.fullName)) ensureRosterStudent(config, record.fullName);
    });
}

function addRosterStudent() {
    const config = getSelectedClassConfig();
    if (!config) {
        showToast("Hãy chọn lớp trước khi thêm học sinh vào danh sách lớp.");
        return;
    }
    const name = normalizeName(window.prompt("Nhập họ tên học sinh cần thêm vào danh sách lớp:"));
    if (!name) return;
    const before = getCurrentRoster().length;
    ensureRosterStudent(config, name);
    const after = getCurrentRoster().length;
    saveState();
    renderAll({ keepForm: true });
    showToast(after > before ? "Đã thêm học sinh vào danh sách lớp." : "Học sinh này đã có trong danh sách lớp.");
}

function importRosterStudents() {
    const config = getSelectedClassConfig();
    if (!config) {
        showToast("Hãy chọn lớp trước khi nhập danh sách lớp.");
        return;
    }
    const raw = window.prompt("Dán danh sách học sinh, mỗi dòng một tên:");
    if (!raw) return;
    const names = raw.split(/\r?\n|;|,/).map(normalizeName).filter(Boolean);
    if (!names.length) {
        showToast("Không tìm thấy tên học sinh hợp lệ.");
        return;
    }
    const before = getCurrentRoster().length;
    names.forEach((name) => ensureRosterStudent(config, name));
    const added = getCurrentRoster().length - before;
    saveState();
    renderAll({ keepForm: true });
    showToast(`Đã nhập danh sách lớp: thêm ${added}, bỏ qua ${names.length - added} tên trùng.`);
}

function handleRosterListClick(event) {
    const button = event.target.closest("button[data-action]");
    const row = event.target.closest("[data-roster-student-id]");
    if (!button || !row) return;
    const studentId = row.dataset.rosterStudentId;
    if (button.dataset.action === "edit-roster-student") editRosterStudent(studentId);
    if (button.dataset.action === "delete-roster-student") deleteRosterStudent(studentId);
}

function extractStudentNamesFromSheetRows(rows) {
    if (!Array.isArray(rows)) return [];
    const headerIndex = findHeaderIndex(rows);
    let nameIndex = -1;
    let dataRows = rows;
    if (headerIndex !== -1) {
        const header = rows[headerIndex] || [];
        nameIndex = header.findIndex((cell) => normalizeHeaderText(cell) === "ho va ten");
        dataRows = rows.slice(headerIndex + 1);
    } else {
        const firstRow = rows.find((row) => Array.isArray(row) && row.some((cell) => normalizeName(cell)));
        if (firstRow) {
            nameIndex = firstRow.findIndex((cell) => /ho\s*va\s*ten|họ\s*và\s*tên/i.test(String(cell || "")));
            if (nameIndex !== -1) dataRows = rows.slice(rows.indexOf(firstRow) + 1);
        }
    }
    if (nameIndex === -1) {
        nameIndex = 0;
        const possible = rows.flat().map(normalizeName).filter(Boolean);
        if (possible.some((value) => normalizeHeaderText(value) === "ho va ten")) return [];
    }
    return dataRows
        .map((row) => normalizeName(row?.[nameIndex]))
        .filter((name) => name && normalizeHeaderText(name) !== "ho va ten" && !/^\d+$/.test(name));
}

async function handleImportRosterExcel(event) {
    const files = Array.from(event.target.files || []).filter((file) => file.name.toLowerCase().endsWith(".xlsx"));
    event.target.value = "";
    const config = getSelectedClassConfig();
    if (!config) {
        showToast("Hãy chọn lớp trước khi nhập danh sách lớp từ Excel.");
        return;
    }
    if (!files.length) return;
    let added = 0;
    let skipped = 0;
    let errorCount = 0;
    for (const file of files) {
        try {
            const entries = await unzipXlsxEntries(await file.arrayBuffer());
            const sheets = parseWorkbookSheets(entries);
            const names = sheets.flatMap((sheet) => extractStudentNamesFromSheetRows(sheet.rows));
            const before = getCurrentRoster().length;
            names.forEach((name) => ensureRosterStudent(config, name));
            const after = getCurrentRoster().length;
            added += after - before;
            skipped += Math.max(0, names.length - (after - before));
        } catch (error) {
            console.error(error);
            errorCount += 1;
        }
    }
    saveState();
    renderAll({ keepForm: true });
    showToast(`Nhập DS Excel xong: thêm ${added}, bỏ qua ${skipped}${errorCount ? `, lỗi ${errorCount} file` : ""}.`);
}

function clearRosterStudents() {
    const config = getSelectedClassConfig();
    if (!config || !getCurrentRoster().length) {
        showToast("Danh sách lớp hiện đang trống.");
        return;
    }
    const ok = window.confirm("Xóa danh sách lớp cố định? Điểm đã nhập vẫn giữ trong dữ liệu điểm, chỉ bỏ danh sách tên cố định.");
    if (!ok) return;
    config.students = [];
    saveState();
    renderAll({ keepForm: true });
    showToast("Đã xóa danh sách lớp cố định.");
}

function renderRosterMeta() {
    if (!elements.rosterMeta) return;
    const roster = sortRosterStudents(getCurrentRoster());
    if (!state.selectedClass) {
        elements.rosterMeta.textContent = "Chọn lớp để quản lý danh sách học sinh cố định.";
        if (elements.rosterList) elements.rosterList.innerHTML = '<div class="empty-state roster-empty">Chưa chọn lớp.</div>';
        return;
    }
    elements.rosterMeta.textContent = roster.length ? `${roster.length} học sinh trong danh sách lớp.` : "Chưa có danh sách học sinh.";
    if (!elements.rosterList) return;
    if (!roster.length) {
        elements.rosterList.innerHTML = '<div class="empty-state roster-empty">Chưa có danh sách học sinh. Bấm + Học sinh hoặc Nhập Excel để tạo danh sách.</div>';
        return;
    }
    elements.rosterList.innerHTML = roster.map((student, index) => `
        <div class="roster-list-row" data-roster-student-id="${escapeHtml(student.id)}">
            <span class="roster-index">${index + 1}</span>
            <span class="roster-student-name">${escapeHtml(student.fullName || student.name || "")}</span>
            <button type="button" class="icon-btn" data-action="edit-roster-student">Sửa</button>
            <button type="button" class="icon-btn danger" data-action="delete-roster-student">Xóa</button>
        </div>
    `).join("");
}

function editRosterStudent(studentId) {
    const config = getSelectedClassConfig();
    if (!config || !Array.isArray(config.students)) return;
    const student = config.students.find((item) => item.id === studentId);
    if (!student) return;
    const oldName = normalizeName(student.fullName || student.name || "");
    const newName = normalizeName(window.prompt("Sửa họ tên học sinh:", oldName));
    if (!newName || newName === oldName) return;
    const duplicate = config.students.some((item) => item.id !== studentId && getSearchableText(item.fullName || item.name) === getSearchableText(newName));
    if (duplicate) {
        showToast("Tên học sinh này đã có trong danh sách lớp.");
        return;
    }
    student.fullName = newName;
    config.students = sortRosterStudents(config.students);
    const bucket = getCurrentRecordsRaw();
    bucket.forEach((record) => {
        if (getSearchableText(record.fullName) === getSearchableText(oldName)) {
            record.fullName = newName;
            record.updatedAt = new Date().toISOString();
        }
    });
    saveState();
    renderAll({ keepForm: true });
    showToast("Đã sửa tên học sinh.");
}

function deleteRosterStudent(studentId) {
    const config = getSelectedClassConfig();
    if (!config || !Array.isArray(config.students)) return;
    const student = config.students.find((item) => item.id === studentId);
    if (!student) return;
    const ok = window.confirm(`Xóa "${student.fullName || student.name}" khỏi danh sách lớp cố định? Điểm đã nhập vẫn giữ lại.`);
    if (!ok) return;
    config.students = config.students.filter((item) => item.id !== studentId);
    saveState();
    renderAll({ keepForm: true });
    showToast("Đã xóa học sinh khỏi danh sách lớp.");
}

function getCurrentRecordByName(fullName) {
    const target = getSearchableText(fullName);
    return getCurrentRecordsRaw().find((record) =>
        getSearchableText(record.fullName) === target &&
        recordBelongsToTest(record, getSelectedTest())
    ) || null;
}

function getDateInputValue() {
    return normalizeDateValue(getSelectedTest()?.examDate || elements.examDateInput?.value || "");
}

function getAbsentValue() {
    return Boolean(elements.absentCheckbox?.checked);
}

function getMakeupValue() {
    return Boolean(elements.makeupCheckbox?.checked);
}

function setFormStatusFields(record = {}) {
    if (elements.absentCheckbox) elements.absentCheckbox.checked = Boolean(record.isAbsent);
    if (elements.makeupCheckbox) {
        elements.makeupCheckbox.checked = Boolean(record.makeupDone);
        elements.makeupCheckbox.disabled = !Boolean(record.isAbsent);
    }
}

function getStatusLabel(record = {}) {
    if (record.isAbsent) return record.makeupDone ? "Vắng · Đã làm bù" : "Vắng · Chưa làm bù";
    return "Đã làm";
}

function getSelectedTest() {
    const config = getSelectedClassConfig();
    if (!config) return null;
    const tests = getTestsForSemester(config, getSelectedSemester());
    return tests.find((test) => test.id === state.selectedTestId) || tests[0] || null;
}

function getSelectedSkill() {
    const config = getSelectedClassConfig();
    const test = getSelectedTest();
    if (!config || !test) return null;
    const skills = getSkillsForTest(config, test, getSelectedSemester());
    return skills.find((skill) => skill.id === state.selectedSkillId) || skills[0] || null;
}

function findTestByRecord(record) {
    const config = getSelectedClassConfig();
    if (!config) return null;
    const semester = normalizeSemester(record?.semester, getSelectedSemester());
    const tests = getTestsForSemester(config, semester);

    if (record?.testId) {
        const byId = tests.find((test) => test.id === record.testId);
        if (byId) return byId;
    }

    return tests.find((test) => getSearchableText(test.name) === getSearchableText(record?.testName || "")) || null;
}

function recordBelongsToTest(record, test, semester = getSelectedSemester()) {
    if (!test) return false;

    const sameTest =
        record?.testId === test.id ||
        getSearchableText(record?.testName || "") === getSearchableText(test.name || "");
    const sameSemester = String(record?.semester || "I") === String(semester || "I");

    return sameTest && sameSemester;
}

function recordBelongsToTestAnySemester(record, test) {
    if (!test) return false;
    const sameSemester = normalizeSemester(record?.semester, "I") === normalizeSemester(test?.semester, getSelectedSemester());
    return sameSemester && (
        record?.testId === test.id ||
        getSearchableText(record?.testName || "") === getSearchableText(test.name || "")
    );
}

function ensureValidSelection() {
    if (!Array.isArray(state.data.schools)) {
        state.data.schools = [];
    }

    if (!state.data.schools.length) {
        state.selectedSchoolId = "";
        state.selectedGrade = "";
        state.selectedClass = "";
        state.selectedSkillId = "";
        state.selectedTestId = "";
        state.selectedSemester = "I";
        return;
    }

    if (!state.data.schools.some((school) => school.id === state.selectedSchoolId)) {
        state.selectedSchoolId = state.data.schools[0].id;
    }

    const school = getSelectedSchool();
    if (!school) return;

    ensureSchoolGradeStructure(school);
    const gradeKeys = getSchoolGradeKeys(school);

    if (!gradeKeys.length) {
        state.selectedGrade = "";
        state.selectedClass = "";
        state.selectedSkillId = "";
        state.selectedTestId = "";
        state.selectedSemester = "I";
        return;
    }

    if (!gradeKeys.includes(state.selectedGrade)) {
        state.selectedGrade = gradeKeys[0];
    }

    const classList = school.grades[state.selectedGrade] || [];
    if (!classList.includes(state.selectedClass)) {
        state.selectedClass = classList[0] || "";
    }

    if (!state.selectedClass) {
        state.selectedSkillId = "";
        state.selectedTestId = "";
        state.selectedSemester = "I";
        return;
    }

    const config = ensureClassConfigForSchool(school, state.selectedGrade, state.selectedClass);
    if (!SEMESTER_LABELS[state.selectedSemester]) {
        state.selectedSemester = "I";
    }

    const tests = getTestsForSemester(config, state.selectedSemester);
    if (!tests.some((test) => test.id === state.selectedTestId)) {
        state.selectedTestId = tests[0]?.id || "";
    }

    const selectedTest = tests.find((test) => test.id === state.selectedTestId) || tests[0] || null;
    const skills = getSkillsForTest(config, selectedTest, state.selectedSemester);
    if (!skills.some((skill) => skill.id === state.selectedSkillId)) {
        state.selectedSkillId = skills[0]?.id || "";
    }
}

function migrateLegacyData() {
    if (!storage) return null;

    try {
        const legacyRecords = JSON.parse(storage.getItem(LEGACY_RECORDS_KEY) || "null");
        const legacySettings = JSON.parse(storage.getItem(LEGACY_SETTINGS_KEY) || "{}");
        if (!legacyRecords || typeof legacyRecords !== "object") return null;

        const data = makeDefaultData();
        const school = data.schools[0];

        Object.entries(legacyRecords).forEach(([className, records]) => {
            if (!Array.isArray(records)) return;
            const grade = String(className).match(/^\d+/)?.[0] || "6";
            if (!DEFAULT_GRADES.includes(grade)) return;

            if (!school.grades[grade].includes(className)) {
                school.grades[grade].push(className);
            }

            const config = ensureClassConfigForSchool(school, grade, className);
            const skill = config.skills[0];
            const classKey = getClassKey(school.id, grade, className);
            const recordKey = getRecordKey(classKey, skill.id);

            data.records[recordKey] = records.map((item) => {
                const answers = {
                    part_1: clampInteger(item.part1Correct, 0, 8),
                    part_2: clampInteger(item.part2Correct, 0, 6),
                    part_3: clampInteger(item.part3Correct, 0, 6),
                };
                const computed = computeScoresFromAnswers(answers, skill);

                return {
                    id: item.id || createId("student"),
                    fullName: normalizeName(item.fullName),
                    schoolId: school.id,
                    schoolName: school.name,
                    grade,
                    className,
                    skillId: skill.id,
                    skillName: skill.name,
                    answers,
                    scores: computed.scores,
                    total: computed.total,
                    updatedAt: item.updatedAt || new Date().toISOString(),
                };
            });
        });

        state.data = data;
        state.selectedSchoolId = school.id;
        state.selectedGrade = legacySettings.selectedGrade || "6";
        state.selectedClass = legacySettings.selectedClass || "";
        state.selectedSkillId = DEFAULT_SKILL_ID;
        state.selectedTestId = "";
        state.selectedSemester = "I";
        state.sortMode = legacySettings.sortMode || "given";
        ensureValidSelection();
        return true;
    } catch (error) {
        return null;
    }
}


function findOrCreateTestForConfig(config, name, semester, preferredId = "") {
    const safeName = normalizeName(name) || "Bài kiểm tra 1";
    const safeSemester = normalizeSemester(semester, "I");
    let test = null;

    if (preferredId) {
        test = (config.tests || []).find((item) => item.id === preferredId && testBelongsToSemester(item, safeSemester));
    }

    if (!test) {
        test = (config.tests || []).find((item) => testsHaveSameNameAndSemester(item, safeName, safeSemester));
    }

    if (!test) {
        test = makeTest(safeName, safeSemester);
        if (preferredId && !(config.tests || []).some((item) => item.id === preferredId)) {
            test.id = preferredId;
        }
        config.tests.push(test);
    }

    test.name = safeName;
    test.semester = safeSemester;
    if (!test.examDate) test.examDate = "";
    test.coefficient = normalizeCoefficient(test.coefficient || 1);
    return test;
}

function findOrCreateScopedSkill(config, sourceSkill, test, semester) {
    const safeSemester = normalizeSemester(semester, normalizeSemester(test?.semester, "I"));
    const skillName = normalizeName(sourceSkill?.name) || "Kỹ năng mới";
    let skill = (config.skills || []).find((item) =>
        getSearchableText(item.name) === getSearchableText(skillName) &&
        item.testId === test.id &&
        normalizeSemester(item.semester, safeSemester) === safeSemester
    );

    if (!skill) {
        const canReuseSource = sourceSkill && (!sourceSkill.testId || sourceSkill.testId === test.id) &&
            normalizeSemester(sourceSkill.semester, safeSemester) === safeSemester &&
            !(config.skills || []).some((item) => item !== sourceSkill && item.id === sourceSkill.id);

        skill = canReuseSource ? sourceSkill : {
            ...JSON.parse(JSON.stringify(sourceSkill || makeDefaultSkill(skillName))),
            id: createId("skill_migrated"),
        };

        skill.name = skillName;
        if (!Array.isArray(skill.parts)) skill.parts = [];
        assignSkillToTest(skill, test, safeSemester);
        if (!(config.skills || []).some((item) => item.id === skill.id)) {
            config.skills.push(skill);
        }
    }

    assignSkillToTest(skill, test, safeSemester);
    return skill;
}

function ensureTestsFromRecords() {
    if (!state.data || !Array.isArray(state.data.schools)) return;
    if (!state.data.records || typeof state.data.records !== "object") state.data.records = {};

    state.data.schools.forEach((school) => {
        Object.entries(school.grades || {}).forEach(([grade, classes]) => {
            (classes || []).forEach((className) => {
                const config = ensureClassConfigForSchool(school, grade, className);
                const classKey = getClassKey(school.id, grade, className);
                config.tests = Array.isArray(config.tests) ? config.tests : [];
                config.skills = Array.isArray(config.skills) ? config.skills : [];

                // Chuẩn hóa bài làm: mỗi bài làm thuộc đúng 1 học kỳ.
                const normalizedTests = [];
                (config.tests || []).forEach((test) => {
                    const safeSemester = normalizeSemester(test.semester, "I");
                    const safeName = normalizeName(test.name || "Bài kiểm tra 1");
                    const existing = normalizedTests.find((item) => testsHaveSameNameAndSemester(item, safeName, safeSemester));
                    if (!existing) {
                        normalizedTests.push({ ...test, name: safeName, semester: safeSemester });
                    }
                });
                config.tests = normalizedTests;

                const originalSkills = [...(config.skills || [])];
                const finalSkillIds = new Set();
                const migratedRecordsByKey = new Map();

                originalSkills.forEach((sourceSkill) => {
                    if (!sourceSkill || !sourceSkill.id) return;
                    if (!Array.isArray(sourceSkill.parts)) sourceSkill.parts = [];
                    const sourceRecordKey = getRecordKey(classKey, sourceSkill.id);
                    const records = Array.isArray(state.data.records[sourceRecordKey]) ? state.data.records[sourceRecordKey] : [];

                    if (!records.length) {
                        if (sourceSkill.testId) {
                            const existingTest = config.tests.find((test) => test.id === sourceSkill.testId) ||
                                findOrCreateTestForConfig(config, sourceSkill.testName || "Bài kiểm tra 1", sourceSkill.semester || "I", sourceSkill.testId);
                            assignSkillToTest(sourceSkill, existingTest, existingTest.semester);
                            finalSkillIds.add(sourceSkill.id);
                        }
                        return;
                    }

                    records.forEach((record) => {
                        const semester = normalizeSemester(record.semester, normalizeSemester(sourceSkill.semester, "I"));
                        const testName = normalizeName(record.testName || sourceSkill.testName || "Bài kiểm tra 1");
                        const test = findOrCreateTestForConfig(config, testName, semester, record.testId || sourceSkill.testId || "");
                        const targetSkill = findOrCreateScopedSkill(config, sourceSkill, test, semester);
                        finalSkillIds.add(targetSkill.id);

                        const targetRecord = {
                            ...record,
                            schoolId: school.id,
                            schoolName: school.name,
                            grade,
                            className,
                            testId: test.id,
                            testName: test.name,
                            semester: test.semester,
                            skillId: targetSkill.id,
                            skillName: targetSkill.name,
                        };
                        const targetRecordKey = getRecordKey(classKey, targetSkill.id);
                        if (!migratedRecordsByKey.has(targetRecordKey)) migratedRecordsByKey.set(targetRecordKey, []);
                        migratedRecordsByKey.get(targetRecordKey).push(targetRecord);
                    });

                    if (sourceSkill.testId) finalSkillIds.add(sourceSkill.id);
                    delete state.data.records[sourceRecordKey];
                });

                migratedRecordsByKey.forEach((records, recordKey) => {
                    const existing = Array.isArray(state.data.records[recordKey]) ? state.data.records[recordKey] : [];
                    const merged = [...existing];
                    records.forEach((record) => {
                        const duplicateIndex = merged.findIndex((item) =>
                            getSearchableText(item.fullName) === getSearchableText(record.fullName) &&
                            item.testId === record.testId &&
                            normalizeSemester(item.semester, "I") === normalizeSemester(record.semester, "I")
                        );
                        if (duplicateIndex !== -1) merged[duplicateIndex] = { ...merged[duplicateIndex], ...record };
                        else merged.push(record);
                    });
                    state.data.records[recordKey] = merged;
                });

                config.skills = (config.skills || []).filter((skill) => {
                    if (!skill || !skill.id) return false;
                    if (skill.testId) return true;
                    return finalSkillIds.has(skill.id);
                });
                config.tests.sort((a, b) => normalizeSemester(a.semester, "I").localeCompare(normalizeSemester(b.semester, "I")) || collator.compare(a.name, b.name));
            });
        });
    });
}

async function loadState() {
    try {
        const result = await apiRequest("/api/state");
        state.storageAvailable = true;
        state.data = result.data && typeof result.data === "object" ? result.data : makeDefaultData();
        const settings = result.settings || {};
        state.selectedSchoolId = settings.selectedSchoolId || "";
        state.selectedGrade = settings.selectedGrade || "6";
        state.selectedClass = settings.selectedClass || "";
        state.selectedSkillId = settings.selectedSkillId || "";
        state.selectedTestId = settings.selectedTestId || "";
        state.selectedSemester = settings.selectedSemester || "I";
        state.scoreViewMode = settings.scoreViewMode || "test";
        state.scoreViewSemester = settings.scoreViewSemester || state.selectedSemester || "I";
        state.scoreSheetTestId = settings.scoreSheetTestId || "";
        state.sortMode = settings.sortMode || "given";

        if (!state.data.schools || !Array.isArray(state.data.schools)) {
            state.data = makeDefaultData();
        }
    } catch (error) {
        console.warn("SQLite Server unavailable, using browser fallback:", error.message);
        state.storageAvailable = false;
        try {
            const saved = JSON.parse(storage?.getItem(STORAGE_KEY) || "null");
            const settings = JSON.parse(storage?.getItem(SETTINGS_KEY) || "{}");
            if (saved && Array.isArray(saved.schools) && saved.schools.length) {
                state.data = {
                    schools: saved.schools,
                    records: saved.records && typeof saved.records === "object" ? saved.records : {},
                };
                state.selectedSchoolId = settings.selectedSchoolId || "";
                state.selectedGrade = settings.selectedGrade || "6";
                state.selectedClass = settings.selectedClass || "";
                state.selectedSkillId = settings.selectedSkillId || "";
                state.selectedTestId = settings.selectedTestId || "";
                state.selectedSemester = settings.selectedSemester || "I";
                state.scoreViewMode = settings.scoreViewMode || "test";
                state.scoreViewSemester = settings.scoreViewSemester || state.selectedSemester || "I";
                state.scoreSheetTestId = settings.scoreSheetTestId || "";
                state.sortMode = settings.sortMode || "given";
            } else {
                state.data = makeDefaultData();
            }
        } catch {
            state.data = makeDefaultData();
        }
    }

    ensureTestsFromRecords();
    ensureValidSelection();
}

function saveState() {
    scheduleSaveState("app data change");
}

function clampInteger(value, min, max) {
    if (value === "" || value === null || value === undefined) return 0;
    const num = Math.floor(Number(value));
    if (Number.isNaN(num)) return 0;
    return Math.min(max, Math.max(min, num));
}

function clampPositiveInteger(value, fallback = 1) {
    if (value === "" || value === null || value === undefined) return fallback;
    const num = Math.floor(Number(value));
    if (!Number.isFinite(num) || num < 1) return fallback;
    return num;
}

function clampPositiveNumber(value, fallback = 1) {
    if (value === "" || value === null || value === undefined) return fallback;
    const num = Number(value);
    if (!Number.isFinite(num) || num <= 0) return fallback;
    return Number(num.toFixed(2));
}

function calcPartScore(correct, maxQuestions, maxPoints) {
    const safeQuestions = Math.max(1, Number(maxQuestions || 1));
    const safePoints = Math.max(0, Number(maxPoints || 0));
    const safeCorrect = clampInteger(correct, 0, safeQuestions);
    return (safeCorrect / safeQuestions) * safePoints;
}

function computeScoresFromAnswers(answers, skill) {
    const scores = {};
    let total = 0;

    (skill?.parts || []).forEach((part) => {
        const correct = clampInteger(answers?.[part.id], 0, part.maxQuestions);
        const score = calcPartScore(correct, part.maxQuestions, part.maxPoints);
        scores[part.id] = Number(score.toFixed(2));
        total += score;
    });

    return {
        scores,
        total: Number(total.toFixed(2)),
    };
}

function getNamePieces(fullName) {
    const normalized = normalizeName(fullName);
    const parts = normalized.split(" ").filter(Boolean);
    if (!parts.length) {
        return { full: "", surname: "", middle: "", given: "" };
    }

    return {
        full: normalized,
        surname: parts[0] || "",
        middle: parts.slice(1, -1).join(" "),
        given: parts[parts.length - 1] || "",
    };
}

function compareStudentsFactory(mode) {
    return (a, b) => {
        const aName = getNamePieces(a.fullName);
        const bName = getNamePieces(b.fullName);

        if (mode === "full") {
            return collator.compare(aName.full, bName.full);
        }

        return (
            collator.compare(aName.given, bName.given) ||
            collator.compare(aName.middle, bName.middle) ||
            collator.compare(aName.surname, bName.surname) ||
            collator.compare(aName.full, bName.full)
        );
    };
}

function getCurrentComparator() {
    return compareStudentsFactory(state.sortMode);
}

function getCurrentRecordsRaw() {
    const recordKey = getSelectedRecordKey();
    if (!recordKey) return [];
    if (!Array.isArray(state.data.records[recordKey])) {
        state.data.records[recordKey] = [];
    }
    return state.data.records[recordKey];
}

function getCurrentRecords() {
    const skill = getSelectedSkill();
    const test = getSelectedTest();
    const records = getCurrentRecordsRaw()
        .map((record) => recalculateRecord(record, skill))
        .filter((record) => recordBelongsToTest(record, test));
    const keyword = getSearchableText(state.searchText);
    const filtered = keyword
        ? records.filter((item) => getSearchableText(item.fullName).includes(keyword))
        : records;

    return [...filtered].sort(getCurrentComparator());
}

function recordUsesManualScores(record) {
    return record?.scoreMode === "manual" && record.scores && typeof record.scores === "object";
}

function estimateCorrectFromScore(score, part) {
    const numericScore = Number(score || 0);
    const maxPoints = Number(part?.maxPoints || 0);
    const maxQuestions = Math.max(1, Number(part?.maxQuestions || 1));
    if (!Number.isFinite(numericScore) || maxPoints <= 0) return 0;
    return clampInteger(Math.round((numericScore / maxPoints) * maxQuestions), 0, maxQuestions);
}

function getDisplayCorrectAnswer(record, part) {
    const rawAnswer = record?.answers?.[part.id];
    if (rawAnswer !== undefined && rawAnswer !== null && rawAnswer !== "") {
        return clampInteger(rawAnswer, 0, part.maxQuestions);
    }
    if (recordUsesManualScores(record)) {
        return estimateCorrectFromScore(record?.scores?.[part.id], part);
    }
    return 0;
}

function recalculateRecord(record, skill) {
    if (recordUsesManualScores(record)) {
        const partScores = {};
        let manualTotal = 0;
        let hasPartScore = false;

        (skill?.parts || []).forEach((part) => {
            const score = Number(record.scores?.[part.id] || 0);
            const safeScore = Number.isFinite(score) ? Number(score.toFixed(2)) : 0;
            partScores[part.id] = safeScore;
            manualTotal += safeScore;
            if (safeScore !== 0) hasPartScore = true;
        });

        record.scores = partScores;
        record.total = Number((hasPartScore ? manualTotal : Number(record.total || 0)).toFixed(2));
        record.skillName = skill?.name || record.skillName || "";
        return record;
    }

    const computed = computeScoresFromAnswers(record.answers || {}, skill);
    record.scores = computed.scores;
    record.total = computed.total;
    record.skillName = skill?.name || record.skillName || "";
    return record;
}

function getRecordAnswersForForm(record) {
    if (!recordUsesManualScores(record)) return record.answers || {};

    const skill = getSelectedSkill();
    const answers = { ...(record.answers || {}) };

    (skill?.parts || []).forEach((part) => {
        if (answers[part.id] !== undefined && answers[part.id] !== null && answers[part.id] !== "") return;

        const score = Number(record.scores?.[part.id]);
        const maxPoints = Number(part.maxPoints || 0);
        const maxQuestions = Math.max(1, Number(part.maxQuestions || 1));

        if (!Number.isFinite(score) || maxPoints <= 0) {
            answers[part.id] = 0;
            return;
        }

        answers[part.id] = clampInteger(Math.round((score / maxPoints) * maxQuestions), 0, maxQuestions);
    });

    return answers;
}

function recalculateCurrentSkillRecords() {
    const skill = getSelectedSkill();
    if (!skill) return;
    getCurrentRecordsRaw().forEach((record) => recalculateRecord(record, skill));
}

function renderSelectors() {
    ensureValidSelection();
    const selectedSchool = getSelectedSchool();

    elements.schoolSelect.innerHTML = state.data.schools.length
        ? state.data.schools
            .map((school) => `<option value="${escapeHtml(school.id)}">${escapeHtml(school.name)}</option>`)
            .join("")
        : '<option value="">Nhập tên trường</option>';
    elements.schoolSelect.value = state.selectedSchoolId;
    elements.schoolSelect.disabled = !state.data.schools.length;

    const gradeKeys = getSchoolGradeKeys(selectedSchool);
    elements.gradeSelect.innerHTML = gradeKeys.length
        ? gradeKeys.map((grade) => `<option value="${escapeHtml(grade)}">${escapeHtml(getGradeLabel(grade))}</option>`).join("")
        : '<option value="">Chưa có khối</option>';
    elements.gradeSelect.disabled = !selectedSchool || !gradeKeys.length;
    elements.gradeSelect.value = state.selectedGrade;

    const classes = selectedSchool?.grades?.[state.selectedGrade] || [];
    elements.classSelect.disabled = !selectedSchool || !state.selectedGrade || !classes.length;
    elements.classSelect.innerHTML = classes.length
        ? classes.map((className) => `<option value="${escapeHtml(className)}">${escapeHtml(className)}</option>`).join("")
        : '<option value="">Chưa có lớp</option>';
    elements.classSelect.value = state.selectedClass;

    const config = getSelectedClassConfig();

    elements.semesterSelect.disabled = !state.selectedClass;
    elements.semesterSelect.value = getSelectedSemester();

    const tests = getTestsForSemester(config, getSelectedSemester());
    elements.testSelect.disabled = !state.selectedClass || !tests.length;
    elements.testSelect.innerHTML = tests.length
        ? tests.map((test) => `<option value="${escapeHtml(test.id)}">${escapeHtml(test.name)}</option>`).join("")
        : '<option value="">Chưa có bài làm trong học kỳ này</option>';
    elements.testSelect.value = state.selectedTestId;

    const selectedTest = getSelectedTest();
    if (elements.examDateInput) elements.examDateInput.value = selectedTest?.examDate ? formatDateForDisplay(selectedTest.examDate) : "";
    if (elements.scoreCoefficientInput) elements.scoreCoefficientInput.value = selectedTest ? normalizeCoefficient(selectedTest.coefficient) : "";
    const skills = getSkillsForTest(config, selectedTest, getSelectedSemester());
    elements.skillSelect.disabled = !state.selectedClass || !selectedTest || !skills.length;
    elements.skillSelect.innerHTML = skills.length
        ? skills.map((skill) => `<option value="${escapeHtml(skill.id)}">${escapeHtml(skill.name)}</option>`).join("")
        : '<option value="">Chưa có kỹ năng cho bài làm này</option>';
    elements.skillSelect.value = state.selectedSkillId;
    renderSelectedTestMeta();
    renderScoreViewSelectors();
}

function renderSelectedTestMeta() {
    const test = getSelectedTest();
    if (!elements.selectedTestMeta) return;

    if (!test) {
        elements.selectedTestMeta.textContent = "Chưa có bài làm. Hãy bấm + Bài để tạo bài làm trước khi nhập điểm.";
        return;
    }

    const dateText = test.examDate ? ` · Ngày: ${formatDateForDisplay(test.examDate)}` : "";
    const coefficientText = ` · Hệ số: x${formatScore(normalizeCoefficient(test.coefficient))}`;
    elements.selectedTestMeta.textContent = `Đang chấm: ${SEMESTER_LABELS[getSelectedSemester()]} · ${test.name}${dateText}${coefficientText}. Kỹ năng và part thuộc riêng bài làm này.`;
}

function renderScoreViewSelectors() {
    const config = getSelectedClassConfig();
    if (!elements.scoreViewModeSelect || !elements.scoreViewSemesterSelect || !elements.scoreSheetSelect) return;
    elements.scoreViewModeSelect.value = state.scoreViewMode || "test";
    elements.scoreViewSemesterSelect.value = normalizeSemester(state.scoreViewSemester, getSelectedSemester());
    const tests = getTestsForSemester(config, elements.scoreViewSemesterSelect.value);
    elements.scoreSheetSelect.disabled = (state.scoreViewMode || "test") !== "test" || !tests.length;
    elements.scoreSheetSelect.innerHTML = tests.length
        ? tests.map((test) => {
            const date = test.examDate ? ` - ${formatDateForDisplay(test.examDate)}` : "";
            return `<option value="${escapeHtml(test.id)}">${escapeHtml(test.name + date)}</option>`;
        }).join("")
        : '<option value="">Chưa có bài làm</option>';
    if (!tests.some((test) => test.id === state.scoreSheetTestId)) {
        state.scoreSheetTestId = state.selectedTestId || tests[0]?.id || "";
    }
    elements.scoreSheetSelect.value = state.scoreSheetTestId;
}

function getCurrentFormAnswers() {
    const answers = {};
    elements.partScoreList.querySelectorAll("input[data-score-part-id]").forEach((input) => {
        answers[input.dataset.scorePartId] = input.value;
    });
    return answers;
}

function renderPartScoreInputs(presetAnswers = null) {
    const skill = getSelectedSkill();
    const parts = skill?.parts || [];
    const answers = presetAnswers || getCurrentFormAnswers();

    if (!state.selectedClass || !skill || !parts.length) {
        elements.partScoreList.innerHTML = `
      <div class="empty-state">Hãy chọn bài làm, tạo kỹ năng và tạo ít nhất 1 part để nhập điểm.</div>
    `;
        elements.totalScore.textContent = "0";
        return;
    }

    elements.partScoreList.innerHTML = parts
        .map((part) => {
            const value = answers?.[part.id] ?? "";
            return `
        <div class="part-score-card">
          <div class="part-meta">
            <h3>${escapeHtml(part.label)}</h3>
            <p>${formatScore(part.maxPoints)} điểm · ${part.maxQuestions} câu</p>
          </div>
          <label class="field inline-field">
            <span>Số câu đúng</span>
            <input
              type="number"
              min="0"
              max="${part.maxQuestions}"
              step="1"
              inputmode="numeric"
              placeholder="0 - ${part.maxQuestions}"
              value="${escapeHtml(value)}"
              data-score-part-id="${escapeHtml(part.id)}"
            />
          </label>
          <div class="score-box">
            <span>Điểm</span>
            <strong data-score-output-id="${escapeHtml(part.id)}">0</strong>
          </div>
        </div>
      `;
        })
        .join("");

    updateComputedScores();
}

function renderPartConfig() {
    const skill = getSelectedSkill();
    const school = getSelectedSchool();

    if (!school || !state.selectedClass || !skill) {
        elements.currentConfigLabel.textContent = "Chưa chọn lớp";
        elements.partsConfigList.innerHTML = '<div class="empty-state">Chọn trường, lớp, bài làm và kỹ năng để chỉnh part.</div>';
        return;
    }

    elements.currentConfigLabel.textContent = `${school.name} · Khối ${state.selectedGrade} · Lớp ${state.selectedClass} · ${SEMESTER_LABELS[getSelectedSemester()]} · ${getSelectedTest()?.name || "Chưa có bài"} · ${skill.name}`;

    elements.partsConfigList.innerHTML = skill.parts
        .map(
            (part) => `
        <div class="part-config-row" data-config-part-id="${escapeHtml(part.id)}">
          <label class="field">
            <span>Tên part</span>
            <input type="text" value="${escapeHtml(part.label)}" data-part-field="label" maxlength="40" />
          </label>
          <label class="field">
            <span>Số câu</span>
            <input type="number" min="1" step="1" value="${part.maxQuestions}" data-part-field="maxQuestions" />
          </label>
          <label class="field">
            <span>Số điểm</span>
            <input type="number" min="0.25" step="0.25" value="${part.maxPoints}" data-part-field="maxPoints" />
          </label>
          <button type="button" class="icon-btn danger" data-action="delete-part" data-id="${escapeHtml(part.id)}">Xóa</button>
        </div>
      `
        )
        .join("");
}

function updateComputedScores() {
    const skill = getSelectedSkill();
    if (!skill) {
        elements.totalScore.textContent = "0";
        return { answers: {}, scores: {}, total: 0 };
    }

    const answers = {};
    const scores = {};
    let total = 0;

    skill.parts.forEach((part) => {
        const input = elements.partScoreList.querySelector(`input[data-score-part-id="${CSS.escape(part.id)}"]`);
        const output = elements.partScoreList.querySelector(`[data-score-output-id="${CSS.escape(part.id)}"]`);
        const correct = clampInteger(input?.value, 0, part.maxQuestions);
        const score = calcPartScore(correct, part.maxQuestions, part.maxPoints);

        answers[part.id] = correct;
        scores[part.id] = Number(score.toFixed(2));
        total += score;

        if (output) output.textContent = formatScore(score);
    });

    const finalTotal = Number(total.toFixed(2));
    elements.totalScore.textContent = formatScore(finalTotal);
    return { answers, scores, total: finalTotal };
}

function resetForm(keepFocus = true, options = {}) {
    const keepExamDate = options.keepExamDate !== false;
    const currentDate = getDateInputValue();
    state.editingId = null;
    elements.studentName.value = "";
    clearDraft();
    renderPartScoreInputs({});
    setFormStatusFields({ examDate: keepExamDate ? currentDate : "", isAbsent: false, makeupDone: false });
    elements.saveBtn.textContent = "Lưu học sinh";

    if (keepFocus && !elements.studentName.disabled) {
        elements.studentName.focus();
    }
}

function renderLabels() {
    const school = getSelectedSchool();
    const skill = getSelectedSkill();
    const test = getSelectedTest();

    if (!school || !state.selectedClass || !skill) {
        elements.currentClassLabel.textContent = "Chưa chọn lớp hoặc kỹ năng";
        return;
    }

    const testLabel = test ? ` · ${SEMESTER_LABELS[getSelectedSemester()]} · ${test.name}` : " · Chưa chọn bài làm";
    elements.currentClassLabel.textContent = `Đang chấm: ${school.name} · Khối ${state.selectedGrade} · Lớp ${state.selectedClass} · ${skill.name}${testLabel}`;
}

function renderStats(records) {
    const count = records.length;
    const totals = records.map((item) => Number(item.total || 0));
    const sum = totals.reduce((acc, cur) => acc + cur, 0);

    elements.studentCount.textContent = String(count);
    elements.averageScore.textContent = count ? formatScore(sum / count) : "0";
    elements.highestScore.textContent = count ? formatScore(Math.max(...totals)) : "0";
    elements.lowestScore.textContent = count ? formatScore(Math.min(...totals)) : "0";
}

function renderTableHead(skill) {
    const parts = skill?.parts || [];
    const useRosterMode = rosterHasStudents();

    if (useRosterMode) {
        const partHeaders = parts.map((part) => `<th class="numeric">Điểm ${escapeHtml(part.label)}</th>`).join("");
        elements.scoreTableHead.innerHTML = `
    <tr>
      <th class="numeric">STT</th>
      <th>Họ và tên</th>
      <th class="numeric">Vắng</th>
      <th class="numeric">Đã làm bù</th>
      ${partHeaders}
      <th class="numeric">Tổng</th>
      <th class="numeric">Thao tác</th>
    </tr>
  `;
        return;
    }

    const partHeaders = parts
        .map(
            (part) => `
        <th class="numeric">${escapeHtml(part.label)} đúng</th>
        <th class="numeric">Điểm ${escapeHtml(part.label)}</th>
      `
        )
        .join("");

    elements.scoreTableHead.innerHTML = `
    <tr>
      <th class="numeric">STT</th>
      <th>Họ và tên</th>
      <th class="numeric">Trạng thái</th>
      ${partHeaders}
      <th class="numeric">Tổng</th>
      <th class="numeric">Thao tác</th>
    </tr>
  `;
}

function buildRosterRows(records) {
    const roster = sortRosterStudents(getCurrentRoster());
    const rows = roster.map((student) => {
        const fullName = normalizeName(student.fullName || student.name);
        return {
            studentId: student.id,
            fullName,
            record: records.find((record) => getSearchableText(record.fullName) === getSearchableText(fullName)) || null,
            fromRoster: true,
        };
    });

    records.forEach((record) => {
        const exists = rows.some((row) => getSearchableText(row.fullName) === getSearchableText(record.fullName));
        if (!exists) {
            rows.push({ studentId: `record_${record.id}`, fullName: record.fullName, record, fromRoster: false });
        }
    });

    return rows.sort((a, b) => compareStudentsFactory("given")({ fullName: a.fullName }, { fullName: b.fullName }));
}

function getRosterRowInputValue(row, selector) {
    return row.querySelector(selector)?.value ?? "";
}

function calculateRosterRowTotal(row) {
    const skill = getSelectedSkill();
    let total = 0;
    (skill?.parts || []).forEach((part) => {
        const input = row.querySelector(`input[data-roster-score-part-id="${CSS.escape(part.id)}"]`);
        const score = parseScoreValue(input?.value || 0);
        const safeScore = Math.min(Number(part.maxPoints || score || 0), Math.max(0, score));
        total += safeScore;
    });
    const finalTotal = Number(total.toFixed(2));
    const totalElement = row.querySelector("[data-roster-total]");
    if (totalElement) totalElement.textContent = formatScore(finalTotal);
    return finalTotal;
}

function updateRosterMakeupState(row) {
    const absent = row.querySelector(".roster-absent")?.checked || false;
    const makeup = row.querySelector(".roster-makeup");
    if (makeup) {
        makeup.disabled = !absent;
        if (!absent) makeup.checked = false;
    }
}

function renderRosterScoreTable(skill, records) {
    const rows = buildRosterRows(records);
    const partCount = skill?.parts?.length || 0;
    const colSpan = 6 + partCount;
    renderStats(records);

    if (elements.saveAllRosterScoresBtn) elements.saveAllRosterScoresBtn.classList.remove("hidden");

    if (!rows.length) {
        elements.scoreTableBody.innerHTML = `<tr><td colspan="${colSpan}" class="empty-state">Danh sách lớp đang trống.</td></tr>`;
        return;
    }

    elements.scoreTableBody.innerHTML = rows.map((row, index) => {
        const record = row.record || {};
        const partCells = (skill.parts || []).map((part) => {
            const score = record.scores?.[part.id] ?? "";
            return `
                <td class="numeric">
                    <input class="roster-input roster-score-input" type="number" min="0" max="${Number(part.maxPoints || 10)}" step="0.25" value="${escapeHtml(score)}" data-roster-score-part-id="${escapeHtml(part.id)}" disabled />
                </td>`;
        }).join("");
        return `
            <tr data-roster-row="1" data-student-id="${escapeHtml(row.studentId)}" data-record-id="${escapeHtml(record.id || "")}" data-full-name="${escapeHtml(row.fullName)}">
                <td class="numeric">${index + 1}</td>
                <td class="roster-name-cell">${escapeHtml(row.fullName)}${row.fromRoster ? "" : " <span class=\"badge\">ngoài DS</span>"}</td>
                <td class="numeric"><input class="roster-check roster-absent" type="checkbox" ${record.isAbsent ? "checked" : ""} disabled /></td>
                <td class="numeric"><input class="roster-check roster-makeup" type="checkbox" ${record.makeupDone ? "checked" : ""} ${(record.isAbsent ? "" : "disabled") + " disabled"} /></td>
                ${partCells}
                <td class="numeric"><span class="roster-row-total" data-roster-total>${formatScore(record.total || 0)}</span></td>
                <td><div class="roster-actions">
                    <button type="button" class="icon-btn" data-action="edit-roster-score-row">Sửa</button>
                    ${record.id ? `<button type="button" class="icon-btn danger" data-action="delete" data-id="${escapeHtml(record.id)}">Xóa điểm</button>` : ""}
                </div></td>
            </tr>`;
    }).join("");

    elements.scoreTableBody.querySelectorAll("tr[data-roster-row]").forEach((row) => calculateRosterRowTotal(row));
}

function getRecordsForCurrentSkillNameAcrossTests() {
    const school = getSelectedSchool();
    const config = getSelectedClassConfig();
    const classKey = getSelectedClassKey();
    const selectedSkill = getSelectedSkill();
    if (!school || !config || !classKey || !selectedSkill) return [];
    const targetName = getSearchableText(selectedSkill.name);
    const records = [];
    (config.skills || []).forEach((skill) => {
        if (getSearchableText(skill.name) !== targetName) return;
        const recordKey = getRecordKey(classKey, skill.id);
        const bucket = Array.isArray(state.data.records[recordKey]) ? state.data.records[recordKey] : [];
        bucket.forEach((record) => records.push({ ...recalculateRecord(record, skill), skillName: skill.name }));
    });
    return records;
}

function renderSummaryScoreTable(mode) {
    const school = getSelectedSchool();
    const skill = getSelectedSkill();
    if (!school || !state.selectedClass || !skill) {
        elements.scoreTableHead.innerHTML = "";
        elements.scoreTableBody.innerHTML = '<tr><td class="empty-state">Chọn lớp và kỹ năng để xem tổng kết.</td></tr>';
        renderStats([]);
        return;
    }
    const summaryMode = mode === "year-summary" ? "YEAR" : normalizeSemester(state.scoreViewSemester, getSelectedSemester());
    const records = getRecordsForCurrentSkillNameAcrossTests();
    const rows = buildSummarySheetRows(records, school, state.selectedGrade, state.selectedClass, skill, summaryMode);
    if (!rows || rows.length < 7) {
        elements.scoreTableHead.innerHTML = "";
        elements.scoreTableBody.innerHTML = '<tr><td class="empty-state">Chưa có dữ liệu để hiển thị tổng kết.</td></tr>';
        renderStats([]);
        return;
    }
    const headerIndex = rows.findIndex((row) => row[0] === "STT");
    const header = rows[headerIndex] || [];
    const dataRows = rows.slice(headerIndex + 1).filter((row) => row.some((cell) => normalizeName(cell) !== ""));
    elements.currentClassLabel.textContent = `${school.name} · ${getGradeLabel(state.selectedGrade)} · Lớp ${state.selectedClass} · ${skill.name} · ${summaryMode === "YEAR" ? "Tổng kết cả năm" : `Tổng kết HK ${summaryMode}`}`;
    elements.scoreTableHead.innerHTML = `<tr>${header.map((cell, index) => `<th class="${index === 0 || index === header.length - 1 ? "numeric" : ""}">${escapeHtml(cell)}</th>`).join("")}</tr>`;
    elements.scoreTableBody.innerHTML = dataRows.map((row) => `<tr>${header.map((_, index) => `<td class="${index === 0 || index === header.length - 1 ? "numeric" : ""}">${escapeHtml(row[index] ?? "")}</td>`).join("")}</tr>`).join("");
    const totals = dataRows.map((row) => Number(row[row.length - 1])).filter(Number.isFinite).map((total) => ({ total }));
    renderStats(totals);
}

function renderTable() {
    const skill = getSelectedSkill();
    renderLabels();
    renderTableHead(skill);

    if (elements.saveAllRosterScoresBtn) elements.saveAllRosterScoresBtn.classList.add("hidden");

    if ((state.scoreViewMode || "test") !== "test") {
        renderSummaryScoreTable(state.scoreViewMode);
        return;
    }

    const rosterMode = rosterHasStudents();
    const colSpan = rosterMode ? 6 + (skill?.parts?.length || 0) : 5 + (skill?.parts?.length || 0) * 2;

    if (!state.selectedClass || !skill) {
        elements.scoreTableBody.innerHTML = `<tr><td colspan="${colSpan}" class="empty-state">Chọn trường, lớp và kỹ năng để bắt đầu chấm điểm.</td></tr>`;
        renderStats([]);
        return;
    }

    if (!getSelectedTest()) {
        elements.scoreTableBody.innerHTML = `<tr><td colspan="${colSpan}" class="empty-state">Hãy tạo và chọn một bài làm trước khi nhập điểm.</td></tr>`;
        renderStats([]);
        return;
    }

    const records = getCurrentRecords();

    if (rosterMode) {
        renderRosterScoreTable(skill, records);
        return;
    }

    renderStats(records);

    if (!records.length) {
        elements.scoreTableBody.innerHTML = `<tr><td colspan="${colSpan}" class="empty-state">Chưa có dữ liệu cho bài làm đang chọn.</td></tr>`;
        return;
    }

    elements.scoreTableBody.innerHTML = records
        .map((item, index) => {
            const partCells = skill.parts
                .map((part) => {
                    const correct = getDisplayCorrectAnswer(item, part);
                    const score = item.scores?.[part.id] ?? 0;
                    return `
            <td class="numeric">${correct}</td>
            <td class="numeric">${formatScore(score)}</td>
          `;
                })
                .join("");

            return `
        <tr>
          <td class="numeric">${index + 1}</td>
          <td>${escapeHtml(item.fullName)}</td>
          <td class="numeric">${escapeHtml(getStatusLabel(item))}</td>
          ${partCells}
          <td class="numeric"><span class="total-pill">${formatScore(item.total)}</span></td>
          <td>
            <div class="row-actions">
              <button class="icon-btn" data-action="edit" data-id="${escapeHtml(item.id)}">Sửa</button>
              <button class="icon-btn danger" data-action="delete" data-id="${escapeHtml(item.id)}">Xóa</button>
            </div>
          </td>
        </tr>
      `;
        })
        .join("");
}

function renderAll(options = {}) {
    const keepForm = Boolean(options.keepForm);
    const currentAnswers = keepForm ? getCurrentFormAnswers() : null;
    renderSelectors();
    renderPartConfig();
    renderRosterMeta();
    renderPartScoreInputs(keepForm ? currentAnswers : {});
    renderTable();
    elements.sortModeSelect.value = state.sortMode;
    elements.searchInput.value = state.searchText;
}

function validateForm() {
    const school = getSelectedSchool();
    const skill = getSelectedSkill();

    if (!school) {
        showToast("Vui lòng tạo hoặc chọn trường.");
        elements.schoolSelect.focus();
        return false;
    }

    if (!state.selectedClass) {
        showToast("Vui lòng chọn hoặc thêm lớp.");
        elements.classSelect.focus();
        return false;
    }

    if (!skill) {
        showToast("Vui lòng tạo hoặc chọn kỹ năng cho bài làm đang chọn.");
        elements.skillSelect.focus();
        return false;
    }

    if (!Array.isArray(skill.parts) || !skill.parts.length) {
        showToast("Vui lòng tạo ít nhất 1 part trước khi nhập điểm.");
        elements.addPartBtn?.focus();
        return false;
    }

    const fullName = normalizeName(elements.studentName.value);
    if (!fullName) {
        showToast("Vui lòng nhập họ tên học sinh.");
        elements.studentName.focus();
        return false;
    }

    const test = getSelectedTest();
    if (!test) {
        showToast("Vui lòng tạo hoặc chọn bài làm trước khi nhập điểm.");
        elements.testSelect?.focus();
        return false;
    }

    skill.parts.forEach((part) => {
        const input = elements.partScoreList.querySelector(`input[data-score-part-id="${CSS.escape(part.id)}"]`);
        if (!input) return;
        input.value = clampInteger(input.value, 0, part.maxQuestions);
    });

    updateComputedScores();
    return true;
}

function makeRecord() {
    const school = getSelectedSchool();
    const skill = getSelectedSkill();
    const test = getSelectedTest();
    const computed = updateComputedScores();

    return {
        id: state.editingId || createId("student"),
        fullName: normalizeName(elements.studentName.value),
        schoolId: school.id,
        schoolName: school.name,
        grade: state.selectedGrade,
        className: state.selectedClass,
        skillId: skill.id,
        skillName: skill.name,
        testId: test.id,
        testName: test.name,
        semester: getSelectedSemester(),
        testCoefficient: normalizeCoefficient(test.coefficient),
        answers: computed.answers,
        scores: computed.scores,
        total: computed.total,
        examDate: getDateInputValue(),
        isAbsent: getAbsentValue(),
        makeupDone: getMakeupValue(),
        statusText: getStatusLabel({ isAbsent: getAbsentValue(), makeupDone: getMakeupValue() }),
        updatedAt: new Date().toISOString(),
    };
}

function upsertRecord(event) {
    event.preventDefault();
    if (!validateForm()) return;

    const recordKey = getSelectedRecordKey();
    if (!recordKey) return;

    if (!Array.isArray(state.data.records[recordKey])) {
        state.data.records[recordKey] = [];
    }

    const record = makeRecord();
    const config = getSelectedClassConfig();
    if (config) ensureRosterStudent(config, record.fullName);
    const bucket = state.data.records[recordKey];
    const wasEditing = Boolean(state.editingId);

    const duplicateIndex = bucket.findIndex(
        (item) =>
            getSearchableText(item.fullName) === getSearchableText(record.fullName) &&
            recordBelongsToTest(item, getSelectedTest()) &&
            item.id !== record.id
    );

    if (duplicateIndex !== -1) {
        const shouldReplace = window.confirm(
            `Học sinh "${record.fullName}" đã có bài "${record.testName}" (${SEMESTER_LABELS[record.semester] || record.semester}) trong lớp ${state.selectedClass}, kỹ năng ${record.skillName}. Bạn có muốn ghi đè điểm cũ không?`
        );
        if (!shouldReplace) return;
        bucket[duplicateIndex] = { ...bucket[duplicateIndex], ...record };
    } else {
        const editingIndex = bucket.findIndex((item) => item.id === record.id);
        if (editingIndex !== -1) {
            bucket[editingIndex] = record;
        } else {
            bucket.push(record);
        }
    }

    saveState();
    resetForm(false);
    renderAll({ keepForm: false });
    clearDraft();
    if (!elements.studentName.disabled) elements.studentName.focus();
    showToast(wasEditing ? "Đã cập nhật điểm học sinh." : "Đã lưu điểm học sinh và cập nhật danh sách lớp cố định.");
}

function buildRecordFromRosterRow(row) {
    const school = getSelectedSchool();
    const skill = getSelectedSkill();
    const test = getSelectedTest();
    if (!school || !skill || !test || !row) return null;

    const fullName = normalizeName(row.dataset.fullName || "");
    if (!fullName) return null;

    const scores = {};
    const answers = {};
    let hasScoreInput = false;
    let total = 0;

    (skill.parts || []).forEach((part) => {
        const input = row.querySelector(`input[data-roster-score-part-id="${CSS.escape(part.id)}"]`);
        const rawText = String(input?.value ?? "").trim();
        const rawScore = parseScoreValue(rawText);
        const maxPoints = Number(part.maxPoints || rawScore || 0);
        const score = Number(Math.min(maxPoints, Math.max(0, rawScore)).toFixed(2));
        if (rawText !== "") hasScoreInput = true;
        scores[part.id] = score;
        answers[part.id] = estimateCorrectFromScore(score, part);
        total += score;
        if (input && rawText !== String(score)) input.value = rawText === "" ? "" : score;
    });

    const existingRecordId = row.dataset.recordId || "";
    const examDate = getDateInputValue();
    const isAbsent = Boolean(row.querySelector(".roster-absent")?.checked);
    const makeupDone = Boolean(row.querySelector(".roster-makeup")?.checked);

    if (!existingRecordId && !hasScoreInput && !isAbsent) {
        return null;
    }

    return {
        id: existingRecordId || createId("student"),
        fullName,
        schoolId: school.id,
        schoolName: school.name,
        grade: state.selectedGrade,
        className: state.selectedClass,
        skillId: skill.id,
        skillName: skill.name,
        testId: test.id,
        testName: test.name,
        semester: getSelectedSemester(),
        testCoefficient: normalizeCoefficient(test.coefficient),
        answers,
        scores,
        total: Number(total.toFixed(2)),
        examDate,
        isAbsent,
        makeupDone: isAbsent ? makeupDone : false,
        statusText: getStatusLabel({ isAbsent, makeupDone }),
        scoreMode: "manual",
        updatedAt: new Date().toISOString(),
    };
}

function saveRosterScoreRow(row, options = {}) {
    const record = buildRecordFromRosterRow(row);
    if (!record) return false;

    const recordKey = getSelectedRecordKey();
    if (!recordKey) return false;
    if (!Array.isArray(state.data.records[recordKey])) state.data.records[recordKey] = [];

    const bucket = state.data.records[recordKey];
    const existingIndex = bucket.findIndex((item) =>
        (item.id && item.id === record.id) ||
        (getSearchableText(item.fullName) === getSearchableText(record.fullName) && recordBelongsToTest(item, getSelectedTest()))
    );

    if (existingIndex !== -1) {
        record.id = bucket[existingIndex].id || record.id;
        bucket[existingIndex] = { ...bucket[existingIndex], ...record };
    } else {
        bucket.push(record);
    }

    row.dataset.recordId = record.id;
    calculateRosterRowTotal(row);
    if (!options.deferSave) saveState();
    return true;
}

function saveAllRosterScoreRows() {
    const rows = Array.from(elements.scoreTableBody.querySelectorAll("tr[data-roster-row]"));
    if (!rows.length) {
        showToast("Không có dòng danh sách lớp để lưu.");
        return;
    }
    let saved = 0;
    rows.forEach((row) => {
        if (saveRosterScoreRow(row, { deferSave: true })) saved += 1;
    });
    saveState();
    renderTable();
    showToast(`Đã lưu ${saved} dòng điểm trong danh sách lớp.`);
}

function editRecord(id) {
    const bucket = getCurrentRecordsRaw();
    const record = bucket.find((item) => item.id === id);
    if (!record) return;

    state.editingId = record.id;
    elements.studentName.value = record.fullName;
    const recordTest = findTestByRecord(record);
    if (recordTest) {
        state.selectedTestId = recordTest.id;
        state.selectedSemester = SEMESTER_LABELS[record.semester] ? record.semester : "I";
        renderSelectors();
    }
    setFormStatusFields(record);
    renderPartScoreInputs(getRecordAnswersForForm(record));
    elements.saveBtn.textContent = "Cập nhật học sinh";
    elements.studentName.focus();

    if (recordUsesManualScores(record)) {
        showToast("Dòng nhập từ Excel chỉ có điểm. Hãy kiểm tra số câu đúng trước khi cập nhật.");
    } else {
        showToast(`Đang sửa: ${record.fullName}`);
    }
}

function deleteRecord(id) {
    const recordKey = getSelectedRecordKey();
    const bucket = getCurrentRecordsRaw();
    const record = bucket.find((item) => item.id === id);
    if (!record || !recordKey) return;

    const ok = window.confirm(`Xóa học sinh "${record.fullName}" khỏi kỹ năng đang chọn?`);
    if (!ok) return;

    addTrashItems([buildRecordTrashItem(record, recordKey, "Xóa 1 dòng điểm học sinh")]);
    state.data.records[recordKey] = bucket.filter((item) => item.id !== id);
    saveState();
    renderTable();
    if (state.editingId === id) {
        resetForm();
    }
    showToast("Đã xóa học sinh.");
}

function clearCurrentSkill() {
    const recordKey = getSelectedRecordKey();
    const skill = getSelectedSkill();
    if (!recordKey || !skill) {
        showToast("Hãy chọn kỹ năng trước khi xóa dữ liệu.");
        return;
    }

    const count = (state.data.records[recordKey] || []).length;
    if (!count) {
        showToast("Kỹ năng này chưa có dữ liệu để xóa.");
        return;
    }

    const ok = window.confirm(`Xóa toàn bộ ${count} học sinh của kỹ năng ${skill.name} trong lớp ${state.selectedClass}?`);
    if (!ok) return;

    addTrashItems((state.data.records[recordKey] || []).map((record) =>
        buildRecordTrashItem(record, recordKey, "Xóa điểm kỹ năng đang chọn")
    ));
    state.data.records[recordKey] = [];
    saveState();
    renderTable();
    resetForm();
    showToast("Đã xóa điểm kỹ năng đang chọn.");
}

function addSchool() {
    const name = normalizeName(window.prompt("Nhập tên trường mới:"));
    if (!name) return;

    const isDuplicate = state.data.schools.some((school) => getSearchableText(school.name) === getSearchableText(name));
    if (isDuplicate) {
        showToast("Tên trường này đã tồn tại.");
        return;
    }

    const gradesInput = window.prompt("Nhập khối của trường, ví dụ: 6 hoặc 7,8:");
    const gradeList = parseGradeList(gradesInput);
    if (!gradeList.length) {
        showToast("Bạn cần nhập ít nhất 1 khối, ví dụ: 6 hoặc 7,8.");
        return;
    }

    const school = {
        id: createId("school"),
        name,
        grades: makeGradesObject(gradeList),
        classConfigs: {},
    };

    state.data.schools.push(school);
    state.selectedSchoolId = school.id;
    state.selectedGrade = gradeList[0] || "";
    state.selectedClass = "";
    state.selectedSkillId = "";
    state.selectedTestId = "";
    saveState();
    resetForm(false);
    renderAll();
    showToast(`Đã thêm trường mới với ${gradeList.map(getGradeLabel).join(", ")}.`);
}

function deleteSchool() {
    const school = getSelectedSchool();
    if (!school) return;

    const ok = window.confirm(`Xóa trường "${school.name}" và toàn bộ dữ liệu điểm thuộc trường này?`);
    if (!ok) return;

    const trashItems = [];
    Object.keys(state.data.records).forEach((recordKey) => {
        if (recordKey.startsWith(`${school.id}::`)) {
            (state.data.records[recordKey] || []).forEach((record) => {
                trashItems.push(buildRecordTrashItem(record, recordKey, "Xóa trường kèm điểm học sinh"));
            });
            delete state.data.records[recordKey];
        }
    });
    addTrashItems(trashItems);

    state.data.schools = state.data.schools.filter((item) => item.id !== school.id);
    state.selectedSchoolId = state.data.schools[0]?.id || "";
    state.selectedClass = "";
    state.selectedSkillId = "";
    ensureValidSelection();
    saveState();
    resetForm(false);
    renderAll();
    showToast("Đã xóa trường.");
}

function addGrade() {
    const school = getSelectedSchool();
    if (!school) {
        showToast("Hãy chọn trường trước khi thêm khối.");
        return;
    }

    ensureSchoolGradeStructure(school);
    const rawGrade = window.prompt("Nhập số khối mới, ví dụ: 8:");
    const grade = normalizeGradeInput(rawGrade);
    if (!grade) {
        showToast("Vui lòng nhập số khối hợp lệ, ví dụ: 8.");
        return;
    }

    if (school.grades[grade]) {
        showToast(`${getGradeLabel(grade)} đã tồn tại trong trường này.`);
        return;
    }

    school.grades[grade] = [];
    state.selectedGrade = grade;
    state.selectedClass = "";
    state.selectedSkillId = "";
    state.selectedTestId = "";
    saveState();
    resetForm(false);
    renderAll();
    showToast(`Đã thêm ${getGradeLabel(grade)}.`);
}

function editGrade() {
    const school = getSelectedSchool();
    if (!school || !state.selectedGrade) {
        showToast("Hãy chọn khối trước khi sửa.");
        return;
    }

    ensureSchoolGradeStructure(school);
    const oldGrade = state.selectedGrade;
    const rawGrade = window.prompt("Nhập số khối mới:", oldGrade);
    const newGrade = normalizeGradeInput(rawGrade);
    if (!newGrade) {
        showToast("Vui lòng nhập số khối hợp lệ.");
        return;
    }

    if (newGrade === oldGrade) return;

    if (school.grades[newGrade]) {
        showToast(`${getGradeLabel(newGrade)} đã tồn tại trong trường này.`);
        return;
    }

    const classList = school.grades[oldGrade] || [];
    school.grades[newGrade] = classList;
    delete school.grades[oldGrade];

    classList.forEach((className) => {
        const oldClassKey = getClassKey(school.id, oldGrade, className);
        const newClassKey = getClassKey(school.id, newGrade, className);

        if (school.classConfigs?.[oldClassKey]) {
            school.classConfigs[newClassKey] = school.classConfigs[oldClassKey];
            delete school.classConfigs[oldClassKey];
        }

        Object.keys(state.data.records).forEach((recordKey) => {
            if (!recordKey.startsWith(`${oldClassKey}::`)) return;
            const newRecordKey = recordKey.replace(`${oldClassKey}::`, `${newClassKey}::`);
            state.data.records[newRecordKey] = state.data.records[recordKey];
            delete state.data.records[recordKey];
            if (Array.isArray(state.data.records[newRecordKey])) {
                state.data.records[newRecordKey].forEach((record) => {
                    record.grade = newGrade;
                });
            }
        });
    });

    state.selectedGrade = newGrade;
    saveState();
    resetForm(false);
    renderAll();
    showToast(`Đã đổi ${getGradeLabel(oldGrade)} thành ${getGradeLabel(newGrade)}.`);
}

function deleteGrade() {
    const school = getSelectedSchool();
    if (!school || !state.selectedGrade) {
        showToast("Hãy chọn khối trước khi xóa.");
        return;
    }

    ensureSchoolGradeStructure(school);
    const grade = state.selectedGrade;
    const classList = school.grades[grade] || [];
    const ok = window.confirm(`Xóa ${getGradeLabel(grade)} và toàn bộ lớp/dữ liệu điểm thuộc khối này?`);
    if (!ok) return;

    const trashItems = [];
    classList.forEach((className) => {
        const classKey = getClassKey(school.id, grade, className);
        trashItems.push(buildMetadataTrashItem(
            "class-metadata",
            { schoolId: school.id, schoolName: school.name, grade, className },
            { grade, className, classConfig: JSON.parse(JSON.stringify(school.classConfigs?.[classKey] || {})) },
            "Xóa khối kèm lớp"
        ));
        Object.keys(state.data.records).forEach((recordKey) => {
            if (recordKey.startsWith(`${classKey}::`)) {
                (state.data.records[recordKey] || []).forEach((record) => {
                    trashItems.push(buildRecordTrashItem(record, recordKey, "Xóa khối kèm điểm học sinh"));
                });
                delete state.data.records[recordKey];
            }
        });
        delete school.classConfigs[classKey];
    });
    addTrashItems(trashItems);

    delete school.grades[grade];
    const remainingGrades = getSchoolGradeKeys(school);
    state.selectedGrade = remainingGrades[0] || "";
    state.selectedClass = "";
    state.selectedSkillId = "";
    state.selectedTestId = "";
    ensureValidSelection();
    saveState();
    resetForm(false);
    renderAll();
    showToast(`Đã xóa ${getGradeLabel(grade)}.`);
}


function addClass() {
    const school = getSelectedSchool();
    if (!school) {
        showToast("Hãy chọn trường trước.");
        return;
    }

    if (!state.selectedGrade) {
        showToast("Hãy thêm hoặc chọn khối trước khi thêm lớp.");
        return;
    }

    const className = normalizeName(window.prompt(`Nhập tên lớp mới cho ${school.name} - ${getGradeLabel(state.selectedGrade)}:`));
    if (!className) return;

    const classes = school.grades[state.selectedGrade] || [];
    if (classes.some((item) => getSearchableText(item) === getSearchableText(className))) {
        showToast("Lớp này đã tồn tại trong trường và khối đang chọn.");
        return;
    }

    classes.push(className);
    classes.sort((a, b) => collator.compare(a, b));
    school.grades[state.selectedGrade] = classes;
    ensureClassConfigForSchool(school, state.selectedGrade, className);

    state.selectedClass = className;
    state.selectedSkillId = "";
    ensureValidSelection();
    saveState();
    resetForm(false);
    renderAll();
    showToast("Đã thêm lớp mới.");
}

function deleteClass() {
    const school = getSelectedSchool();
    if (!school || !state.selectedClass) {
        showToast("Hãy chọn lớp trước khi xóa.");
        return;
    }

    const className = state.selectedClass;
    const ok = window.confirm(`Xóa lớp "${className}" và toàn bộ dữ liệu điểm của lớp này?`);
    if (!ok) return;

    const classKey = getClassKey(school.id, state.selectedGrade, className);
    const trashItems = [buildMetadataTrashItem(
        "class-metadata",
        {
            schoolId: school.id,
            schoolName: school.name,
            grade: state.selectedGrade,
            className,
        },
        {
            grade: state.selectedGrade,
            className,
            classConfig: JSON.parse(JSON.stringify(school.classConfigs?.[classKey] || {})),
        },
        "Xóa lớp"
    )];

    Object.keys(state.data.records).forEach((recordKey) => {
        if (recordKey.startsWith(`${classKey}::`)) {
            (state.data.records[recordKey] || []).forEach((record) => {
                trashItems.push(buildRecordTrashItem(record, recordKey, "Xóa lớp kèm điểm học sinh"));
            });
        }
    });
    addTrashItems(trashItems);

    school.grades[state.selectedGrade] = (school.grades[state.selectedGrade] || []).filter((item) => item !== className);
    delete school.classConfigs[classKey];

    Object.keys(state.data.records).forEach((recordKey) => {
        if (recordKey.startsWith(`${classKey}::`)) {
            delete state.data.records[recordKey];
        }
    });

    state.selectedClass = "";
    state.selectedSkillId = "";
    ensureValidSelection();
    saveState();
    resetForm(false);
    renderAll();
    showToast("Đã xóa lớp.");
}


function updateSelectedTestFromInputs() {
    const test = getSelectedTest();
    if (!test) return;
    test.examDate = normalizeDateValue(elements.examDateInput?.value || "");
    test.coefficient = normalizeCoefficient(elements.scoreCoefficientInput?.value || 1);
    saveState();
    renderSelectedTestMeta();
}

function addTest() {
    const config = getSelectedClassConfig();
    if (!config) {
        showToast("Hãy chọn lớp trước khi thêm bài làm.");
        return;
    }

    const semester = getSelectedSemester();
    const name = normalizeName(window.prompt(`Nhập tên bài làm cho ${SEMESTER_LABELS[semester]}, ví dụ: 15 phút lần 1, 45 phút, Thi học kỳ:`));
    if (!name) return;

    const isDuplicate = config.tests.some((test) => testsHaveSameNameAndSemester(test, name, semester));
    if (isDuplicate) {
        showToast("Tên bài làm này đã tồn tại trong học kỳ đang chọn.");
        return;
    }

    const examDate = normalizeDateValue(window.prompt("Nhập ngày làm bài (có thể bỏ trống, định dạng dd/mm/yyyy hoặc yyyy-mm-dd):", "") || "");
    const coefficient = normalizeCoefficient(window.prompt("Nhập hệ số điểm cho bài này:", "1") || "1");
    const test = makeTest(name, semester, { examDate, coefficient });
    config.tests.push(test);
    config.tests.sort((a, b) => collator.compare(a.name, b.name));
    state.selectedTestId = test.id;
    state.selectedSkillId = "";
    saveState();
    renderAll({ keepForm: true });
    showToast("Đã thêm bài làm mới cho học kỳ đang chọn. Dữ liệu đang nhập đã được giữ lại.");
}

function editTest() {
    const config = getSelectedClassConfig();
    const test = getSelectedTest();
    if (!config || !test) {
        showToast("Hãy chọn bài làm trước khi sửa.");
        return;
    }

    const oldName = test.name;
    const semester = normalizeSemester(test.semester, getSelectedSemester());
    const name = normalizeName(window.prompt(`Sửa tên bài làm trong ${SEMESTER_LABELS[semester]}:`, test.name));
    if (!name) return;

    const duplicate = config.tests.some(
        (item) => item.id !== test.id && testsHaveSameNameAndSemester(item, name, semester)
    );
    if (duplicate) {
        showToast("Tên bài làm này đã tồn tại trong học kỳ đang chọn.");
        return;
    }

    test.name = name;
    test.semester = semester;
    test.examDate = normalizeDateValue(window.prompt("Sửa ngày làm bài (dd/mm/yyyy hoặc yyyy-mm-dd):", formatDateForDisplay(test.examDate || "")) || test.examDate || "");
    test.coefficient = normalizeCoefficient(window.prompt("Sửa hệ số điểm:", String(normalizeCoefficient(test.coefficient))) || test.coefficient || 1);

    const classKey = getSelectedClassKey();
    (config.skills || []).forEach((skill) => {
        if (skill.testId === test.id || (getSearchableText(skill.testName || "") === getSearchableText(oldName) && normalizeSemester(skill.semester, semester) === semester)) {
            skill.testId = test.id;
            skill.testName = test.name;
            skill.semester = semester;
        }
        const recordKey = getRecordKey(classKey, skill.id);
        const records = Array.isArray(state.data.records[recordKey]) ? state.data.records[recordKey] : [];
        records.forEach((record) => {
            const belongsById = record.testId === test.id;
            const belongsByOldName = getSearchableText(record.testName || "") === getSearchableText(oldName) && normalizeSemester(record.semester, semester) === semester;
            if (belongsById || belongsByOldName) {
                record.testId = test.id;
                record.testName = test.name;
                record.semester = semester;
            }
        });
    });

    config.tests.sort((a, b) => collator.compare(a.name, b.name));
    state.selectedTestId = test.id;
    saveState();
    renderAll({ keepForm: true });
    showToast("Đã cập nhật bài làm trong học kỳ đang chọn.");
}

function deleteTest() {
    const config = getSelectedClassConfig();
    const test = getSelectedTest();
    if (!config || !test) {
        showToast("Hãy chọn bài làm trước khi xóa.");
        return;
    }

    const semester = normalizeSemester(test.semester, getSelectedSemester());
    const classKey = getSelectedClassKey();
    const skillsToDelete = (config.skills || []).filter((skill) => skillBelongsToTest(skill, test, semester));
    let recordCount = 0;
    skillsToDelete.forEach((skill) => {
        const recordKey = getRecordKey(classKey, skill.id);
        recordCount += (state.data.records[recordKey] || []).filter((record) => recordBelongsToTestAnySemester(record, test)).length;
    });

    const ok = window.confirm(
        `Xóa bài làm "${test.name}" chỉ trong ${SEMESTER_LABELS[semester]}?${recordCount ? `
Điều này cũng xóa ${recordCount} dòng điểm và các kỹ năng/part thuộc bài làm này.` : ""}`
    );
    if (!ok) return;

    const trashItems = [buildMetadataTrashItem(
        "test-metadata",
        {
            schoolId: getSelectedSchool()?.id,
            schoolName: getSelectedSchool()?.name,
            grade: state.selectedGrade,
            className: state.selectedClass,
            semester,
            testId: test.id,
            testName: test.name,
        },
        { test: JSON.parse(JSON.stringify(test)), skills: JSON.parse(JSON.stringify(skillsToDelete)) },
        "Xóa bài làm trong học kỳ đang chọn"
    )];

    skillsToDelete.forEach((skill) => {
        const recordKey = getRecordKey(classKey, skill.id);
        (state.data.records[recordKey] || []).filter((record) => recordBelongsToTestAnySemester(record, test)).forEach((record) => {
            trashItems.push(buildRecordTrashItem(record, recordKey, "Xóa bài làm kèm điểm học sinh"));
        });
        delete state.data.records[recordKey];
    });
    addTrashItems(trashItems);

    config.skills = (config.skills || []).filter((skill) => !skillsToDelete.some((item) => item.id === skill.id));
    config.tests = (config.tests || []).filter((item) => item.id !== test.id);
    const remainingTests = getTestsForSemester(config, semester);
    state.selectedTestId = remainingTests[0]?.id || "";
    state.selectedSkillId = "";
    saveState();
    resetForm(false);
    renderAll();
    showToast("Đã xóa bài làm trong học kỳ đang chọn.");
}

function addSkill() {
    const config = getSelectedClassConfig();
    const test = getSelectedTest();
    if (!config) {
        showToast("Hãy chọn lớp trước khi thêm kỹ năng.");
        return;
    }
    if (!test) {
        showToast("Hãy tạo hoặc chọn bài làm trong học kỳ đang chọn trước khi thêm kỹ năng.");
        return;
    }

    const name = normalizeName(window.prompt(`Nhập tên kỹ năng mới cho bài "${test.name}" (${SEMESTER_LABELS[getSelectedSemester()]}), ví dụ: Listening, Writing, Speaking:`));
    if (!name) return;

    const duplicate = getSkillsForTest(config, test, getSelectedSemester()).some(
        (skill) => getSearchableText(skill.name) === getSearchableText(name)
    );
    if (duplicate) {
        showToast("Kỹ năng này đã tồn tại trong bài làm đang chọn.");
        return;
    }

    const skill = assignSkillToTest(makeDefaultSkill(name), test, getSelectedSemester());
    config.skills.push(skill);
    state.selectedSkillId = skill.id;
    saveState();
    renderAll({ keepForm: true });
    showToast("Đã thêm kỹ năng mới cho bài làm đang chọn. Hãy bấm + Thêm part để tự tạo part.");
}

function deleteSkill() {
    const config = getSelectedClassConfig();
    const skill = getSelectedSkill();
    const test = getSelectedTest();
    if (!config || !skill || !test) {
        showToast("Hãy chọn bài làm và kỹ năng trước khi xóa.");
        return;
    }

    const ok = window.confirm(`Xóa kỹ năng "${skill.name}" khỏi bài "${test.name}" (${SEMESTER_LABELS[getSelectedSemester()]}) và toàn bộ điểm thuộc kỹ năng này?`);
    if (!ok) return;

    const classKey = getSelectedClassKey();
    const recordKey = getRecordKey(classKey, skill.id);
    const trashItems = (state.data.records[recordKey] || []).map((record) =>
        buildRecordTrashItem(record, recordKey, "Xóa kỹ năng kèm điểm học sinh")
    );
    addTrashItems(trashItems);
    delete state.data.records[recordKey];

    config.skills = (config.skills || []).filter((item) => item.id !== skill.id);
    const remainingSkills = getSkillsForTest(config, test, getSelectedSemester());
    state.selectedSkillId = remainingSkills[0]?.id || "";
    saveState();
    resetForm(false);
    renderAll();
    showToast("Đã xóa kỹ năng khỏi bài làm đang chọn.");
}

function addPart() {
    const skill = getSelectedSkill();
    if (!skill) {
        showToast("Hãy chọn kỹ năng trước khi thêm part.");
        return;
    }

    skill.parts.push({
        id: createId("part"),
        label: `Part ${skill.parts.length + 1}`,
        maxQuestions: 1,
        maxPoints: 1,
    });

    saveState();
    renderAll({ keepForm: true });
    showToast("Đã thêm part mới.");
}

function deletePart(partId) {
    const skill = getSelectedSkill();
    if (!skill) return;

    const part = skill.parts.find((item) => item.id === partId);
    if (!part) return;

    const ok = window.confirm(`Xóa ${part.label}? Điểm đã lưu của part này cũng sẽ bị bỏ khỏi tổng điểm.`);
    if (!ok) return;

    skill.parts = skill.parts.filter((item) => item.id !== partId);
    getCurrentRecordsRaw().forEach((record) => {
        if (record.answers) delete record.answers[partId];
        if (record.scores) delete record.scores[partId];
        recalculateRecord(record, skill);
    });

    saveState();
    renderAll({ keepForm: true });
    showToast("Đã xóa part.");
}

function updatePartConfig(input) {
    const row = input.closest("[data-config-part-id]");
    const skill = getSelectedSkill();
    if (!row || !skill) return;

    const part = skill.parts.find((item) => item.id === row.dataset.configPartId);
    if (!part) return;

    const field = input.dataset.partField;

    if (field === "label") {
        part.label = normalizeName(input.value) || "Part";
        input.value = part.label;
    }

    if (field === "maxQuestions") {
        part.maxQuestions = clampPositiveInteger(input.value, part.maxQuestions || 1);
        input.value = part.maxQuestions;
    }

    if (field === "maxPoints") {
        part.maxPoints = clampPositiveNumber(input.value, part.maxPoints || 1);
        input.value = part.maxPoints;
    }

    recalculateCurrentSkillRecords();
    saveState();
    renderPartScoreInputs(getCurrentFormAnswers());
    renderTable();
}

function handlePartConfigClick(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    if (button.dataset.action === "delete-part") {
        deletePart(button.dataset.id);
    }
}

function setRosterRowEditing(row, editing = true) {
    if (!row) return;
    row.classList.toggle("editing", editing);
    row.querySelectorAll(".roster-score-input, .roster-absent, .roster-makeup").forEach((input) => {
        input.disabled = !editing;
    });
    updateRosterMakeupState(row);
    const button = row.querySelector('button[data-action="edit-roster-score-row"]');
    if (button) button.textContent = editing ? "Đóng sửa" : "Sửa";
}

function autoSaveRosterScoreRow(row) {
    if (!row) return;
    calculateRosterRowTotal(row);
    const saved = saveRosterScoreRow(row, { deferSave: true });
    if (saved) scheduleSaveState("autosave roster score row");
}

function handleTableAction(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    if (action === "edit-roster-score-row") {
        const row = button.closest("tr[data-roster-row]");
        const nextEditing = !row.classList.contains("editing");
        setRosterRowEditing(row, nextEditing);
    } else if (action === "edit") {
        editRecord(id);
    } else if (action === "delete") {
        deleteRecord(id);
    }
}

function getSortedRecordsForSkill(recordKey, skill, mode = "given") {
    const records = Array.isArray(state.data.records[recordKey]) ? state.data.records[recordKey] : [];
    return records.map((record) => recalculateRecord(record, skill)).sort(compareStudentsFactory(mode));
}

function getSelectedExportContext() {
    const test = getSelectedTest();
    return {
        testId: test?.id || "",
        testName: normalizeName(test?.name || ""),
        semester: getSelectedSemester(),
    };
}

function recordBelongsToExportContext(record, context = getSelectedExportContext()) {
    if (!context.testName) return true;
    const sameSemester = String(record?.semester || "I") === String(context.semester || "I");
    const sameTest =
        record?.testId === context.testId ||
        getSearchableText(record?.testName || "") === getSearchableText(context.testName);
    return sameSemester && sameTest;
}

function collectSkillSheetFromContext(school, grade, className, skill, options = {}) {
    const classKey = getClassKey(school.id, grade, className);
    const recordKey = getRecordKey(classKey, skill.id);
    const exportContext = options.exportContext || getSelectedExportContext();
    const includeAllTests = Boolean(options.includeAllTests);
    const records = getSortedRecordsForSkill(recordKey, skill, "given")
        .filter((record) => includeAllTests || recordBelongsToExportContext(record, exportContext));

    if (!records.length) return null;

    return {
        sheetName: `${className}-${skill.name}`,
        meta: { school, grade, className, skill },
        rows: buildSheetRows(records, school, grade, className, skill),
    };
}

function collectCurrentSkillSheet() {
    const school = getSelectedSchool();
    const skill = getSelectedSkill();
    if (!school || !skill || !state.selectedGrade || !state.selectedClass) return null;
    return collectSkillSheetFromContext(school, state.selectedGrade, state.selectedClass, skill);
}

function collectCurrentClassSheets() {
    const school = getSelectedSchool();
    const config = getSelectedClassConfig();
    if (!school || !config || !state.selectedGrade || !state.selectedClass) return [];

    return (config.skills || [])
        .map((skill) => collectSkillSheetFromContext(school, state.selectedGrade, state.selectedClass, skill))
        .filter(Boolean);
}

function collectCurrentGradeSheets() {
    const school = getSelectedSchool();
    if (!school || !state.selectedGrade) return [];

    const sheets = [];
    (school.grades?.[state.selectedGrade] || []).forEach((className) => {
        const config = ensureClassConfigForSchool(school, state.selectedGrade, className);
        (config.skills || []).forEach((skill) => {
            const sheet = collectSkillSheetFromContext(school, state.selectedGrade, className, skill);
            if (sheet) sheets.push(sheet);
        });
    });
    return sheets;
}

function collectCurrentSchoolSheets() {
    const school = getSelectedSchool();
    if (!school) return [];

    const sheets = [];
    getSchoolGradeKeys(school).forEach((grade) => {
        (school.grades[grade] || []).forEach((className) => {
            const config = ensureClassConfigForSchool(school, grade, className);
            (config.skills || []).forEach((skill) => {
                const sheet = collectSkillSheetFromContext(school, grade, className, skill);
                if (sheet) sheets.push(sheet);
            });
        });
    });
    return sheets;
}

function collectAllSheets() {
    const sheets = [];

    state.data.schools.forEach((school) => {
        getSchoolGradeKeys(school).forEach((grade) => {
            (school.grades[grade] || []).forEach((className) => {
                const config = ensureClassConfigForSchool(school, grade, className);
                (config.skills || []).forEach((skill) => {
                    const sheet = collectSkillSheetFromContext(school, grade, className, skill, { includeAllTests: true });
                    if (sheet) sheets.push(sheet);
                });
            });
        });
    });

    return sheets;
}

function getSemesterFileLabel(semester = getSelectedSemester()) {
    return SEMESTER_LABELS[semester] ? `HK-${semester}` : "HK-I";
}

function buildScoreExportFileLabel(scope, parts = {}) {
    const school = parts.school || getSelectedSchool();
    const test = getSelectedTest();
    return [
        "bang-diem",
        scope,
        school?.name || "",
        parts.grade ? getGradeLabel(parts.grade) : "",
        parts.className || "",
        parts.skillName || "",
        test?.name || "tat-ca-bai-lam",
        getSemesterFileLabel(),
    ].filter(Boolean).join("-");
}

function exportCurrentSkill() {
    const sheet = collectCurrentSkillSheet();
    if (!sheet) {
        showToast("Kỹ năng đang chọn chưa có dữ liệu phù hợp với bài làm/học kỳ đang chọn để xuất.");
        return;
    }

    exportWorkbook([sheet], buildScoreExportFileLabel("ky-nang", {
        className: state.selectedClass,
        skillName: getSelectedSkill()?.name || "",
    }), getExportOptions());
    showToast("Đã xuất file .xlsx cho kỹ năng đang chọn.");
}

function exportCurrentClass() {
    const sheets = collectCurrentClassSheets();
    if (!sheets.length) {
        showToast("Lớp đang chọn chưa có dữ liệu phù hợp với bài làm/học kỳ đang chọn để xuất.");
        return;
    }

    exportWorkbook(sheets, buildScoreExportFileLabel("lop", { className: state.selectedClass }), getExportOptions());
    showToast("Đã xuất file .xlsx cho lớp đang chọn.");
}

function exportCurrentGrade() {
    const sheets = collectCurrentGradeSheets();
    if (!sheets.length) {
        showToast("Khối đang chọn chưa có dữ liệu phù hợp với bài làm/học kỳ đang chọn để xuất.");
        return;
    }

    exportWorkbook(sheets, buildScoreExportFileLabel("khoi", { grade: state.selectedGrade }), getExportOptions());
    showToast("Đã xuất file .xlsx cho khối đang chọn.");
}

function exportCurrentSchool() {
    const sheets = collectCurrentSchoolSheets();
    if (!sheets.length) {
        showToast("Trường đang chọn chưa có dữ liệu phù hợp với bài làm/học kỳ đang chọn để xuất.");
        return;
    }

    exportWorkbook(sheets, buildScoreExportFileLabel("truong"), getExportOptions());
    showToast("Đã xuất file .xlsx cho trường đang chọn.");
}

function exportAllData() {
    const sheets = collectAllSheets();
    if (!sheets.length) {
        showToast("Chưa có dữ liệu để xuất file.");
        return;
    }

    exportWorkbook(sheets, "bang-diem-tat-ca-du-lieu", getExportOptions());
    showToast("Đã xuất file .xlsx cho toàn bộ dữ liệu.");
}

const SUMMARY_MODE_LABELS = {
    I: "Tổng kết HK I",
    II: "Tổng kết HK II",
    YEAR: "Tổng kết cả năm",
};

function askSummaryMode() {
    const input = window.prompt(
        "Chọn loại file tổng kết:\n\n1 = Tổng kết HK I\n2 = Tổng kết HK II\n3 = Tổng kết cả năm",
        "1"
    );
    if (input === null) return "";
    const value = normalizeName(input).toLowerCase();
    if (value === "2" || value.includes("hk ii") || value === "ii") return "II";
    if (value === "1" || value.includes("hk i") || value === "i") return "I";
    if (value === "3" || value.includes("nam") || value.includes("year")) return "YEAR";
    showToast("Lựa chọn tổng kết không hợp lệ.");
    return "";
}

// SUMMARY FORMULA NOTE:
// App hiện đang tính trung bình theo công thức có hệ số:
//   Trung bình = Tổng(điểm bài làm * hệ số bài làm) / Tổng(hệ số bài làm)
// Nếu trường cần công thức riêng, chỉnh hàm calculateAverageForSummary() và buildSummarySheetRows().
function calculateAverageForSummary(values, coefficients = []) {
    let weightedTotal = 0;
    let coefficientTotal = 0;
    values.forEach((value, index) => {
        const score = Number(value);
        if (!Number.isFinite(score)) return;
        const coefficient = normalizeCoefficient(coefficients[index] ?? 1);
        weightedTotal += score * coefficient;
        coefficientTotal += coefficient;
    });
    if (!coefficientTotal) return "";
    return Number((weightedTotal / coefficientTotal).toFixed(2));
}

function getSummaryTargetSemesters(mode) {
    if (mode === "I") return ["I"];
    if (mode === "II") return ["II"];
    return ["I", "II"];
}

function collectSummaryData(records, mode) {
    const targetSemesters = new Set(getSummaryTargetSemesters(mode));
    const testMapBySemester = { I: new Map(), II: new Map() };
    const studentMap = new Map();

    records.forEach((record) => {
        const semester = SEMESTER_LABELS[record.semester] ? record.semester : "I";
        if (!targetSemesters.has(semester)) return;

        const testName = normalizeName(record.testName) || "Chưa có bài làm";
        const testKey = getSearchableText(testName);
        if (!testMapBySemester[semester].has(testKey)) {
            testMapBySemester[semester].set(testKey, {
                name: testName,
                coefficient: normalizeCoefficient(record.testCoefficient || 1),
            });
        }

        const studentKey = getSearchableText(record.fullName);
        if (!studentMap.has(studentKey)) {
            studentMap.set(studentKey, {
                fullName: normalizeName(record.fullName),
                scores: { I: {}, II: {} },
            });
        }
        studentMap.get(studentKey).scores[semester][testKey] = Number(record.total || 0);
    });

    const getSortedTests = (semester) => [...testMapBySemester[semester].entries()]
        .map(([key, item]) => ({ key, name: item.name, coefficient: normalizeCoefficient(item.coefficient || 1) }))
        .sort((a, b) => collator.compare(a.name, b.name));

    return {
        testsI: getSortedTests("I"),
        testsII: getSortedTests("II"),
        students: [...studentMap.values()].sort(compareStudentsFactory("given")),
    };
}

function buildSummarySheetRows(records, school, grade, className, skill, mode) {
    const summary = collectSummaryData(records, mode);
    if (!summary.students.length) return null;

    const rows = [];
    rows.push(["TỔNG KẾT ĐIỂM"]);
    rows.push([`Trường: ${school.name}`]);
    rows.push([`${getGradeLabel(grade)} · Lớp: ${className} · Kỹ năng: ${skill.name}`]);
    rows.push([`Loại tổng kết: ${SUMMARY_MODE_LABELS[mode] || SUMMARY_MODE_LABELS.YEAR}`]);
    rows.push(["__APP_SUMMARY_FORMULA_NOTE__", "Công thức mặc định: Tổng(điểm * hệ số) / Tổng hệ số. Chỉnh calculateAverageForSummary() trong app.js nếu cần."]);
    rows.push([]);

    if (mode === "I" || mode === "II") {
        const tests = mode === "I" ? summary.testsI : summary.testsII;
        const averageLabel = mode === "I" ? "Trung bình HK I" : "Trung bình HK II";
        rows.push(["STT", "Họ và tên", ...tests.map((test) => `${test.name} (x${formatScore(test.coefficient)})`), averageLabel]);
        summary.students.forEach((student, index) => {
            const scores = tests.map((test) => student.scores[mode][test.key]);
            const coefficients = tests.map((test) => test.coefficient);
            rows.push([index + 1, student.fullName, ...scores.map((score) => Number.isFinite(score) ? score : ""), calculateAverageForSummary(scores, coefficients)]);
        });
        return rows;
    }

    rows.push([
        "STT",
        "Họ và tên",
        ...summary.testsI.map((test) => `HK I - ${test.name} (x${formatScore(test.coefficient)})`),
        "TB HK I",
        ...summary.testsII.map((test) => `HK II - ${test.name} (x${formatScore(test.coefficient)})`),
        "TB HK II",
        "TB cả năm",
    ]);

    summary.students.forEach((student, index) => {
        const scoresI = summary.testsI.map((test) => student.scores.I[test.key]);
        const scoresII = summary.testsII.map((test) => student.scores.II[test.key]);
        const avgI = calculateAverageForSummary(scoresI, summary.testsI.map((test) => test.coefficient));
        const avgII = calculateAverageForSummary(scoresII, summary.testsII.map((test) => test.coefficient));
        // Công thức cả năm hiện để HK I và HK II ngang hệ số. Có thể chỉnh ở đây nếu cần.
        const avgYear = calculateAverageForSummary([avgI, avgII], [1, 1]);
        rows.push([
            index + 1,
            student.fullName,
            ...scoresI.map((score) => Number.isFinite(score) ? score : ""),
            avgI,
            ...scoresII.map((score) => Number.isFinite(score) ? score : ""),
            avgII,
            avgYear,
        ]);
    });

    return rows;
}

function collectCurrentClassSummarySheets(mode) {
    const school = getSelectedSchool();
    const config = getSelectedClassConfig();
    const classKey = getSelectedClassKey();
    if (!school || !config || !classKey) return [];

    const skillGroups = new Map();
    (config.skills || []).forEach((skill) => {
        const recordKey = getRecordKey(classKey, skill.id);
        const records = getSortedRecordsForSkill(recordKey, skill, "given");
        if (!records.length) return;
        const skillName = normalizeName(skill.name) || "Kỹ năng";
        const key = getSearchableText(skillName);
        if (!skillGroups.has(key)) {
            skillGroups.set(key, { skillName, records: [] });
        }
        skillGroups.get(key).records.push(...records.map((record) => ({ ...record, skillName })));
    });

    return [...skillGroups.values()].sort((a, b) => collator.compare(a.skillName, b.skillName)).map((group) => {
        const rows = buildSummarySheetRows(group.records, school, state.selectedGrade, state.selectedClass, { name: group.skillName }, mode);
        if (!rows) return null;
        return {
            sheetName: `Tong ket-${group.skillName}`,
            meta: { school, grade: state.selectedGrade, className: state.selectedClass, skill: { name: group.skillName } },
            rows,
            sheetKind: "summary",
        };
    }).filter(Boolean);
}

function exportSummaryWorkbook(mode = "") {
    const selectedMode = mode || askSummaryMode();
    if (!selectedMode) return;

    const sheets = collectCurrentClassSummarySheets(selectedMode);
    if (!sheets.length) {
        showToast("Lớp đang chọn chưa có dữ liệu phù hợp để xuất tổng kết.");
        return;
    }

    const school = getSelectedSchool();
    const fileLabel = [
        "tong-ket",
        SUMMARY_MODE_LABELS[selectedMode],
        school?.name || "",
        getGradeLabel(state.selectedGrade),
        state.selectedClass,
    ].filter(Boolean).join("-");

    exportWorkbook(sheets, fileLabel, getExportOptions());
    showToast(`Đã xuất file ${SUMMARY_MODE_LABELS[selectedMode]}.`);
}

function handleExportExcel() {
    const mode = elements.exportModeSelect?.value || "current-class";

    if (mode === "current-skill") {
        exportCurrentSkill();
        return;
    }
    if (mode === "current-class") {
        exportCurrentClass();
        return;
    }
    if (mode === "current-grade") {
        exportCurrentGrade();
        return;
    }
    if (mode === "current-school") {
        exportCurrentSchool();
        return;
    }
    if (mode === "all-data") {
        exportAllData();
        return;
    }
    if (mode === "summary-I") {
        exportSummaryWorkbook("I");
        return;
    }
    if (mode === "summary-II") {
        exportSummaryWorkbook("II");
        return;
    }
    if (mode === "summary-YEAR") {
        exportSummaryWorkbook("YEAR");
        return;
    }

    showToast("Chưa chọn loại file xuất hợp lệ.");
}

function getExportOptions() {
    const includeStaticSheet = window.confirm(
        "Bạn có muốn xuất kèm sheet Static thống kê/xếp hạng/biểu đồ không?\n\nOK = Có Static sheet\nCancel = Không có Static sheet"
    );

    return { includeStaticSheet };
}

function sanitizeFileName(value) {
    return removeVietnameseTones(String(value || "file"))
        .replace(/[^a-zA-Z0-9_-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .toLowerCase() || "file";
}

function sanitizeSheetName(name) {
    return String(name || "Sheet")
        .replace(/[\\/?*\[\]:]/g, "-")
        .slice(0, 31);
}

function toExcelColumnName(index) {
    let result = "";
    let current = index + 1;
    while (current > 0) {
        const remainder = (current - 1) % 26;
        result = String.fromCharCode(65 + remainder) + result;
        current = Math.floor((current - 1) / 26);
    }
    return result;
}

function escapeXml(text) {
    return String(text ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

function buildSheetRows(records, school, grade, className, skill) {
    const rows = [];
    const parts = skill?.parts || [];
    const partColumns = parts.map((part) => `Điểm ${part.label}`);
    const hiddenCorrectColumns = parts.map((part) => `__APP_CORRECT__${part.label}`);
    const partConfigPayload = JSON.stringify(parts.map((part) => ({
        label: part.label,
        maxQuestions: Number(part.maxQuestions || 1),
        maxPoints: Number(part.maxPoints || 1),
    })));

    rows.push(["BẢNG ĐIỂM"]);
    rows.push([`Trường: ${school.name}`]);
    rows.push([`${getGradeLabel(grade)} · Lớp: ${className} · Kỹ năng: ${skill.name}`]);
    rows.push(["__APP_SHEET_CONTEXT__", JSON.stringify({
        schoolName: school.name,
        grade,
        className,
        skillName: skill.name,
        skillId: skill.id,
    })]);
    rows.push(["__APP_PART_CONFIG__", partConfigPayload]);
    rows.push([]);

    const groupedRecords = new Map();
    records.forEach((record) => {
        const semester = SEMESTER_LABELS[record.semester] ? record.semester : "I";
        const testName = normalizeName(record.testName) || "Chưa có bài làm";
        const key = `${semester}::${getSearchableText(testName)}`;
        if (!groupedRecords.has(key)) {
            groupedRecords.set(key, {
                semester,
                testName,
                examDate: record.examDate || "",
                coefficient: normalizeCoefficient(record.testCoefficient || 1),
                records: [],
            });
        }
        groupedRecords.get(key).records.push(record);
    });

    const groups = [...groupedRecords.values()].sort((a, b) => {
        const semesterCompare = collator.compare(a.semester, b.semester);
        if (semesterCompare !== 0) return semesterCompare;
        return collator.compare(a.testName, b.testName);
    });

    groups.forEach((group, groupIndex) => {
        if (groupIndex > 0) rows.push([]);
        rows.push(["__APP_GROUP_CONTEXT__", JSON.stringify({ testName: group.testName, semester: group.semester, examDate: group.examDate, coefficient: group.coefficient })]);
        const dateText = group.examDate ? ` · Ngày làm bài: ${formatDateForDisplay(group.examDate)}` : "";
        rows.push([`Bài làm: ${group.testName} · Học kỳ: ${group.semester}${dateText} · Hệ số: x${formatScore(group.coefficient)}`]);
        rows.push(["STT", "Họ và tên", "Tình trạng", "Đã làm bù", ...partColumns, "Tổng điểm", ...hiddenCorrectColumns]);

        [...group.records].sort(compareStudentsFactory("given")).forEach((item, index) => {
            const row = [
                index + 1,
                item.fullName,
                getStatusLabel(item),
                item.isAbsent ? (item.makeupDone ? "Đã làm bù" : "Chưa làm bù") : "",
            ];
            parts.forEach((part) => {
                row.push(Number(item.scores?.[part.id] || 0));
            });
            row.push(Number(item.total || 0));
            parts.forEach((part) => {
                row.push(getDisplayCorrectAnswer(item, part));
            });
            rows.push(row);
        });
    });

    return rows;
}

function groupStatisticItemsBySkill(statItems) {
    const groups = new Map();
    statItems.forEach((item) => {
        const skillName = normalizeName(item.skillName) || "Chưa rõ kỹ năng";
        const grade = normalizeName(item.grade) || "";
        const className = normalizeName(item.className) || "";
        const testName = normalizeName(item.testName) || "Chưa rõ bài làm";
        const semester = normalizeName(item.semester) || "";
        const key = [grade, className, testName, semester, skillName].map(getSearchableText).join("::");
        if (!groups.has(key)) {
            groups.set(key, {
                grade,
                className,
                testName,
                semester,
                skillName,
                title: `${grade ? getGradeLabel(grade) : "Khối chưa rõ"} · Lớp ${className || "chưa rõ"} · ${testName} · ${semester} · ${skillName}`,
                items: [],
            });
        }
        groups.get(key).items.push(item);
    });

    return [...groups.values()].sort((a, b) =>
        compareGrades(a.grade, b.grade) ||
        collator.compare(a.className, b.className) ||
        collator.compare(a.testName, b.testName) ||
        collator.compare(a.semester, b.semester) ||
        collator.compare(a.skillName, b.skillName)
    );
}

function buildStaticSheetEntry(sheetEntries) {
    const statItems = [];

    sheetEntries.forEach((sheet) => {
        statItems.push(...collectStatisticItemsFromSheet(sheet));
    });

    const rows = [];
    const merges = [];
    const charts = [];
    const skillGroups = groupStatisticItemsBySkill(statItems);

    rows.push(["THỐNG KÊ BẢNG ĐIỂM THEO KHỐI - LỚP - BÀI LÀM - KỸ NĂNG", "", "", "", "", "", "", "", ""]);
    merges.push({ from: "A1", to: "I1" });
    rows.push([]);

    skillGroups.forEach((group, groupIndex) => {
        const items = group.items;
        const totals = items.map((item) => Number(item.total || 0));
        const highest = totals.length ? Math.max(...totals) : 0;
        const lowest = totals.length ? Math.min(...totals) : 0;
        const average = totals.length ? Number((totals.reduce((sum, value) => sum + value, 0) / totals.length).toFixed(2)) : 0;

        if (groupIndex > 0) rows.push([], []);

        const skillTitleRow = rows.length + 1;
        rows.push([`NHÓM DỮ LIỆU: ${group.title}`, "", "", "", "", "", "", "", ""]);
        merges.push({ from: `A${skillTitleRow}`, to: `I${skillTitleRow}` });

        rows.push(["Khối", group.grade ? getGradeLabel(group.grade) : "", "Lớp", group.className, "Bài làm", group.testName, "Học kỳ", group.semester, ""]);
        rows.push(["Kỹ năng", group.skillName, "Tổng số dòng", items.length, "Điểm cao nhất", highest, "Điểm thấp nhất", lowest, "Điểm TB", average]);
        rows.push([]);

        const rankingTitleRow = rows.length + 1;
        rows.push([`BẢNG XẾP HẠNG HỌC SINH - ${group.title}`, "", "", "", "", "", "", "", ""]);
        merges.push({ from: `A${rankingTitleRow}`, to: `I${rankingTitleRow}` });
        rows.push(["Hạng", "Khối", "Lớp", "Bài làm", "Học kỳ", "Kỹ năng", "Nguồn dữ liệu", "Họ và tên", "Tổng điểm"]);

        const rankedItems = [...items].sort((a, b) => {
            const scoreCompare = Number(b.total) - Number(a.total);
            if (scoreCompare !== 0) return scoreCompare;
            return collator.compare(a.fullName, b.fullName);
        });

        let currentRank = 0;
        let previousScore = null;
        rankedItems.forEach((item, index) => {
            if (previousScore === null || item.total !== previousScore) {
                currentRank = index + 1;
                previousScore = item.total;
            }
            rows.push([
                currentRank,
                item.grade ? getGradeLabel(item.grade) : "",
                item.className || "",
                item.testName || group.testName || "",
                item.semester || group.semester || "",
                item.skillName || group.skillName || "",
                item.source || "",
                item.fullName,
                item.total,
            ]);
        });

        rows.push([]);
        const groupTitleRow = rows.length + 1;
        rows.push([`TỔNG HỢP NHÓM ĐIỂM - ${group.title}`, "", "", "", "", "", "", ""]);
        merges.push({ from: `A${groupTitleRow}`, to: `H${groupTitleRow}` });
        rows.push(["Khối", "Lớp", "Bài làm", "Học kỳ", "Kỹ năng", "Nhóm điểm", "Số học sinh", "Tỉ lệ %"]);
        const groupDataStartRow = rows.length + 1;

        const groupMap = new Map();
        items.forEach((item) => {
            const score = Number(item.total.toFixed(2));
            groupMap.set(score, (groupMap.get(score) || 0) + 1);
        });

        const groupedScores = [...groupMap.entries()].sort((a, b) => a[0] - b[0]);
        groupedScores.forEach(([score, count]) => {
            const percent = items.length ? Number(((count / items.length) * 100).toFixed(2)) : 0;
            rows.push([group.grade ? getGradeLabel(group.grade) : "", group.className || "", group.testName || "", group.semester || "", group.skillName || "", score, count, percent]);
        });

        const groupDataEndRow = groupDataStartRow + groupedScores.length - 1;
        if (groupedScores.length) {
            const chartStartRow = Math.max(1, groupTitleRow - 2);
            const chartEndRow = groupTitleRow + 20;
            charts.push({
                title: `Tỉ lệ % nhóm điểm - ${group.title}`,
                categoryStartRow: groupDataStartRow,
                categoryEndRow: groupDataEndRow,
                categoryColumn: "F",
                valueColumn: "H",
                anchorCol: 10,
                anchorRow: chartStartRow,
                anchorToCol: 19,
                anchorToRow: chartEndRow,
            });
            while (rows.length < chartEndRow + 2) {
                rows.push([]);
            }
        }
    });

    if (!skillGroups.length) {
        rows.push(["Chưa có dữ liệu thống kê."]);
    }

    return {
        sheetName: "Static",
        rows,
        sheetKind: "static",
        merges,
        charts,
    };
}

function buildColumnWidths(rows) {
    const columnCount = Math.max(...rows.map((row) => row.length), 1);
    return Array.from({ length: columnCount }, (_, index) => {
        const headerText = String(rows.find((row) => normalizeName(row?.[index]))?.[index] || "").toLowerCase();
        const maxTextLength = rows.reduce((max, row) => {
            const value = row?.[index];
            const text = typeof value === "number" ? String(value) : normalizeName(value);
            return Math.max(max, text.length);
        }, 0);

        let minWidth = 10;
        let maxWidth = 56;
        if (index === 0) {
            minWidth = 8;
            maxWidth = 12;
        }
        if (headerText.includes("trường") || headerText.includes("nguồn")) {
            minWidth = 22;
            maxWidth = 56;
        }
        if (headerText.includes("họ") || headerText.includes("tên")) {
            minWidth = 24;
            maxWidth = 60;
        }
        if (headerText.includes("ghi chú")) {
            minWidth = 18;
            maxWidth = 24;
        }
        if (headerText.includes("tỉ lệ")) {
            minWidth = 13;
            maxWidth = 16;
        }
        if (headerText.includes("điểm") || headerText.includes("hạng") || headerText.includes("số học sinh")) {
            minWidth = 12;
            maxWidth = 18;
        }

        const estimated = Math.ceil(Math.min(maxWidth, Math.max(minWidth, maxTextLength * 1.18 + 3)));
        return estimated;
    });
}

function isAppHiddenExcelColumn(rows, columnIndex) {
    // Chỉ ẩn các cột kỹ thuật lưu "số câu đúng" nằm trong header bảng điểm.
    // Không được ẩn cột A vì cột A là STT cần hiển thị cho người dùng.
    if (columnIndex === 0) return false;
    return rows.some((row) => {
        const headers = (row || []).map((cell) => String(cell || ""));
        const isScoreHeader = headers.some((cell) => normalizeHeaderText(cell) === "ho va ten") &&
            headers.some((cell) => normalizeHeaderText(cell) === "tong diem");
        return isScoreHeader && String(row?.[columnIndex] || "").startsWith("__APP_CORRECT__");
    });
}

function isAppHiddenExcelRow(row) {
    return normalizeHeaderText(row?.[0] || "").startsWith("__app_");
}

function buildSheetXml(rows, options = {}) {
    const columnCount = Math.max(...rows.map((row) => row.length), 1);
    const columnWidths = buildColumnWidths(rows);
    const colsXml = columnWidths
        .map((width, index) => {
            const hidden = isAppHiddenExcelColumn(rows, index);
            return `<col min="${index + 1}" max="${index + 1}" width="${hidden ? 0 : width}" customWidth="1"${hidden ? ' hidden="1"' : ' bestFit="1"'}/>`;
        })
        .join("");

    const drawingXml = options.hasDrawing ? '<drawing r:id="rId1"/>' : "";
    const mergeCellsXml = Array.isArray(options.merges) && options.merges.length
        ? `<mergeCells count="${options.merges.length}">${options.merges.map((merge) => `<mergeCell ref="${merge.from}:${merge.to}"/>`).join("")}</mergeCells>`
        : "";

    const sheetDataXml = rows
        .map((row, rowIndex) => {
            const rowNumber = rowIndex + 1;
            const firstCellText = normalizeHeaderText(row?.[0] || "");
            const rowHeaders = row.map(normalizeHeaderText);
            const isStaticSheet = options.sheetKind === "static";
            const isSummarySheet = options.sheetKind === "summary";
            const isScoreSheet = !isStaticSheet;
            const isAppHiddenRow = isAppHiddenExcelRow(row);
            const isStaticSectionTitle = isStaticSheet && (
                firstCellText.includes("thong ke bang diem") ||
                firstCellText.startsWith("ky nang:") ||
                firstCellText.startsWith("nhom du lieu:") ||
                firstCellText.startsWith("bang xep hang") ||
                firstCellText.startsWith("tong hop nhom diem")
            );
            const isScoreTitle = isScoreSheet && (firstCellText === "bang diem" || firstCellText === "tong ket diem");
            const isScoreMeta = isScoreSheet && row.length === 1 && (
                firstCellText.startsWith("truong:") ||
                firstCellText.startsWith("khoi") ||
                firstCellText.startsWith("bai lam:") ||
                firstCellText.startsWith("ten bai lam:") ||
                firstCellText.startsWith("loai tong ket:")
            );
            const isScoreTableHeader = isScoreSheet && rowHeaders.includes("ho va ten") && (
                rowHeaders.includes("tong diem") ||
                rowHeaders.some((header) => header.startsWith("trung binh") || header.startsWith("tb "))
            );
            const isStaticTableHeader = isStaticSheet && (
                (rowHeaders.includes("hang") && rowHeaders.includes("tong diem")) ||
                (rowHeaders.includes("nhom diem") && rowHeaders.includes("ti le %"))
            );
            const rowHeight = isAppHiddenRow
                ? 0
                : (isStaticSectionTitle || isScoreTitle || firstCellText.startsWith("bai lam:") || firstCellText.startsWith("ten bai lam:"))
                    ? 28
                    : isScoreMeta
                        ? 22
                        : row.some((cell) => String(cell ?? "").length > 42)
                            ? 34
                            : 20;

            const cellsXml = row
                .map((value, colIndex) => {
                    const cellRef = `${toExcelColumnName(colIndex)}${rowNumber}`;
                    const isTableHeader = isStaticTableHeader || isScoreTableHeader;
                    const isTitleCell = colIndex === 0 && (
                        isStaticSectionTitle ||
                        isScoreTitle ||
                        firstCellText.startsWith("bai lam:") ||
                        firstCellText.startsWith("ten bai lam:")
                    );
                    const isMetaCell = isScoreMeta && colIndex === 0;
                    const isTextColumn = typeof value !== "number" && String(value ?? "").length > 18;
                    const styleIndex = isTitleCell ? 4 : isMetaCell ? 5 : isTableHeader ? 1 : isTextColumn ? 2 : 3;

                    if (typeof value === "number") {
                        return `<c r="${cellRef}" s="${styleIndex}"><v>${value}</v></c>`;
                    }

                    return `<c r="${cellRef}" t="inlineStr" s="${styleIndex}"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
                })
                .join("");
            return `<row r="${rowNumber}" ht="${rowHeight}" customHeight="1"${isAppHiddenRow ? ' hidden="1"' : ""}>${cellsXml}</row>`;
        })
        .join("");

    const dimensionRef = `A1:${toExcelColumnName(columnCount - 1)}${Math.max(rows.length, 1)}`;

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <dimension ref="${dimensionRef}"/>
  <sheetViews>
    <sheetView workbookViewId="0"/>
  </sheetViews>
  <sheetFormatPr defaultRowHeight="20"/>
  <cols>${colsXml}</cols>
  ${sheetDataXml ? `<sheetData>${sheetDataXml}</sheetData>` : "<sheetData/>"}
  ${mergeCellsXml}
  ${drawingXml}
</worksheet>`;
}

function buildStylesXml() {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="3">
    <font><sz val="11"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font>
    <font><b/><sz val="14"/><color rgb="FF0F172A"/><name val="Calibri"/><family val="2"/></font>
  </fonts>
  <fills count="5">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFDDEBFF"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEAF2FF"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF8FAFC"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border><left style="thin"><color rgb="FFCBD5E1"/></left><right style="thin"><color rgb="FFCBD5E1"/></right><top style="thin"><color rgb="FFCBD5E1"/></top><bottom style="thin"><color rgb="FFCBD5E1"/></bottom><diagonal/></border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="6">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
  </cellXfs>
  <cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`;
}

function makeUniqueSheetName(name, usedNames) {
    const base = sanitizeSheetName(name) || "Sheet";
    let candidate = base;
    let counter = 2;
    while (usedNames.has(candidate.toLowerCase())) {
        const suffix = `-${counter}`;
        candidate = `${base.slice(0, 31 - suffix.length)}${suffix}`;
        counter += 1;
    }
    usedNames.add(candidate.toLowerCase());
    return candidate;
}

function escapeFormulaSheetName(sheetName) {
    return `'${String(sheetName).replace(/'/g, "''")}'`;
}

function buildDrawingXml(chartIds, charts) {
    const anchors = charts.map((chart, index) => {
        const chartId = chartIds[index];
        const fromCol = Number.isFinite(Number(chart.anchorCol)) ? Number(chart.anchorCol) : 7;
        const fromRow = Number.isFinite(Number(chart.anchorRow)) ? Number(chart.anchorRow) : 5;
        const toCol = Number.isFinite(Number(chart.anchorToCol)) ? Number(chart.anchorToCol) : fromCol + 8;
        const toRow = Number.isFinite(Number(chart.anchorToRow)) ? Number(chart.anchorToRow) : fromRow + 18;
        return `
  <xdr:twoCellAnchor editAs="oneCell">
    <xdr:from><xdr:col>${fromCol}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${fromRow}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:from>
    <xdr:to><xdr:col>${toCol}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${toRow}</xdr:row><xdr:rowOff>0</xdr:rowOff></xdr:to>
    <xdr:graphicFrame macro="">
      <xdr:nvGraphicFramePr><xdr:cNvPr id="${chartId + 1}" name="Biểu đồ nhóm điểm ${index + 1}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr>
      <xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm>
      <a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/chart"><c:chart xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:id="rId${index + 1}"/></a:graphicData></a:graphic>
    </xdr:graphicFrame>
    <xdr:clientData/>
  </xdr:twoCellAnchor>`;
    }).join("");

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<xdr:wsDr xmlns:xdr="http://schemas.openxmlformats.org/drawingml/2006/spreadsheetDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
  ${anchors}
</xdr:wsDr>`;
}

function buildDrawingRelsXml(chartIds) {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${chartIds.map((chartId, index) => `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart${chartId}.xml"/>`).join("\n  ")}
</Relationships>`;
}

function buildWorksheetDrawingRelsXml(drawingId) {
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing${drawingId}.xml"/>
</Relationships>`;
}

function buildPieChartXml(chart, sheetName) {
    const escapedSheetName = escapeFormulaSheetName(sheetName);
    const categoryRange = `${escapedSheetName}!$${chart.categoryColumn}$${chart.categoryStartRow}:$${chart.categoryColumn}$${chart.categoryEndRow}`;
    const valueRange = `${escapedSheetName}!$${chart.valueColumn}$${chart.categoryStartRow}:$${chart.valueColumn}$${chart.categoryEndRow}`;

    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <c:lang val="vi-VN"/>
  <c:chart>
    <c:title>
      <c:tx><c:rich><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="vi-VN" sz="1400" b="1"/><a:t>${escapeXml(chart.title)}</a:t></a:r></a:p></c:rich></c:tx>
      <c:layout/>
    </c:title>
    <c:plotArea>
      <c:layout/>
      <c:doughnutChart>
        <c:varyColors val="1"/>
        <c:ser>
          <c:idx val="0"/>
          <c:order val="0"/>
          <c:tx><c:v>${escapeXml(chart.title)}</c:v></c:tx>
          <c:dLbls><c:showLegendKey val="0"/><c:showVal val="0"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="1"/><c:showLeaderLines val="1"/></c:dLbls>
          <c:cat><c:strRef><c:f>${escapeXml(categoryRange)}</c:f></c:strRef></c:cat>
          <c:val><c:numRef><c:f>${escapeXml(valueRange)}</c:f></c:numRef></c:val>
        </c:ser>
        <c:firstSliceAng val="270"/>
        <c:holeSize val="52"/>
      </c:doughnutChart>
    </c:plotArea>
    <c:legend><c:legendPos val="r"/><c:layout/></c:legend>
    <c:plotVisOnly val="1"/>
    <c:dispBlanksAs val="gap"/>
  </c:chart>
  <c:printSettings><c:headerFooter/><c:pageMargins b="0.75" l="0.7" r="0.7" t="0.75" header="0.3" footer="0.3"/><c:pageSetup/></c:printSettings>
</c:chartSpace>`;
}

function buildAutoMerges(rows, sheetKind = "normal") {
    if (sheetKind === "static") return [];
    const columnCount = Math.max(...rows.map((row) => row.length), 1);
    const lastColumn = toExcelColumnName(Math.max(columnCount - 1, 0));
    if (lastColumn === "A") return [];

    return rows
        .map((row, index) => {
            const firstCellText = normalizeHeaderText(row?.[0] || "");
            const shouldMerge = row.length === 1 && (
                firstCellText === "bang diem" ||
                firstCellText === "tong ket diem" ||
                firstCellText.startsWith("truong:") ||
                firstCellText.startsWith("khoi") ||
                firstCellText.startsWith("bai lam:") ||
                firstCellText.startsWith("ten bai lam:") ||
                firstCellText.startsWith("loai tong ket:")
            );
            return shouldMerge ? { from: `A${index + 1}`, to: `${lastColumn}${index + 1}` } : null;
        })
        .filter(Boolean);
}

function getSheetCharts(sheet) {
    if (Array.isArray(sheet.charts)) return sheet.charts;
    if (sheet.chart) return [sheet.chart];
    return [];
}

function buildWorkbookFiles(sheetEntries, options = {}) {
    const usedSheetNames = new Set();
    const normalizedSheets = sheetEntries.map((sheet) => ({
        ...sheet,
        safeSheetName: makeUniqueSheetName(sheet.sheetName, usedSheetNames),
    }));

    let nextDrawingId = 1;
    let nextChartId = 1;
    const sheetDrawingInfo = normalizedSheets.map((sheet) => {
        const charts = getSheetCharts(sheet);
        if (!charts.length) return { drawingId: null, chartIds: [], charts: [] };
        const drawingId = nextDrawingId;
        nextDrawingId += 1;
        const chartIds = charts.map(() => {
            const chartId = nextChartId;
            nextChartId += 1;
            return chartId;
        });
        return { drawingId, chartIds, charts };
    });

    const drawingCount = nextDrawingId - 1;
    const chartCount = nextChartId - 1;

    const workbookSheetsXml = normalizedSheets
        .map((sheet, index) => `<sheet name="${escapeXml(sheet.safeSheetName)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`)
        .join("");

    const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${workbookSheetsXml}</sheets>
</workbook>`;

    const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${normalizedSheets
            .map(
                (_, index) =>
                    `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`
            )
            .join("")}
  <Relationship Id="rId${normalizedSheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

    const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

    const drawingOverrides = Array.from({ length: drawingCount }, (_, index) =>
        `<Override PartName="/xl/drawings/drawing${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>`
    ).join("\n  ");
    const chartOverrides = Array.from({ length: chartCount }, (_, index) =>
        `<Override PartName="/xl/charts/chart${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>`
    ).join("\n  ");

    const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${normalizedSheets
            .map(
                (_, index) =>
                    `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
            )
            .join("")}
  ${drawingOverrides}
  ${chartOverrides}
</Types>`;

    const files = [
        { path: "[Content_Types].xml", content: contentTypesXml },
        { path: "_rels/.rels", content: rootRelsXml },
        { path: "xl/workbook.xml", content: workbookXml },
        { path: "xl/_rels/workbook.xml.rels", content: workbookRelsXml },
        { path: "xl/styles.xml", content: buildStylesXml() },
    ];

    normalizedSheets.forEach((sheet, index) => {
        const sheetNumber = index + 1;
        const drawingInfo = sheetDrawingInfo[index];
        const hasDrawing = Boolean(drawingInfo.drawingId);

        files.push({
            path: `xl/worksheets/sheet${sheetNumber}.xml`,
            content: buildSheetXml(sheet.rows, {
                hasDrawing,
                merges: sheet.merges || buildAutoMerges(sheet.rows, sheet.sheetKind || "normal"),
                sheetKind: sheet.sheetKind || "normal",
            }),
        });

        if (hasDrawing) {
            files.push({
                path: `xl/worksheets/_rels/sheet${sheetNumber}.xml.rels`,
                content: buildWorksheetDrawingRelsXml(drawingInfo.drawingId),
            });
            files.push({
                path: `xl/drawings/drawing${drawingInfo.drawingId}.xml`,
                content: buildDrawingXml(drawingInfo.chartIds, drawingInfo.charts),
            });
            files.push({
                path: `xl/drawings/_rels/drawing${drawingInfo.drawingId}.xml.rels`,
                content: buildDrawingRelsXml(drawingInfo.chartIds),
            });
            drawingInfo.charts.forEach((chart, chartIndex) => {
                const chartId = drawingInfo.chartIds[chartIndex];
                files.push({
                    path: `xl/charts/chart${chartId}.xml`,
                    content: buildPieChartXml(chart, sheet.safeSheetName),
                });
            });
        }
    });

    return files;
}

function makeCrc32Table() {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i += 1) {
        let c = i;
        for (let j = 0; j < 8; j += 1) {
            c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        }
        table[i] = c >>> 0;
    }
    return table;
}

const CRC32_TABLE = makeCrc32Table();

function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i += 1) {
        crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
}

function concatUint8Arrays(chunks) {
    const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
    const merged = new Uint8Array(totalLength);
    let offset = 0;
    chunks.forEach((chunk) => {
        merged.set(chunk, offset);
        offset += chunk.length;
    });
    return merged;
}

function writeUInt16LE(view, offset, value) {
    view.setUint16(offset, value, true);
}

function writeUInt32LE(view, offset, value) {
    view.setUint32(offset, value >>> 0, true);
}

function createZipStore(files) {
    const encoder = new TextEncoder();
    const localParts = [];
    const centralParts = [];
    let offset = 0;

    files.forEach((file) => {
        const nameBytes = encoder.encode(file.path);
        const dataBytes = encoder.encode(file.content);
        const fileCrc = crc32(dataBytes);

        const localHeader = new Uint8Array(30 + nameBytes.length);
        const localView = new DataView(localHeader.buffer);
        writeUInt32LE(localView, 0, 0x04034b50);
        writeUInt16LE(localView, 4, 20);
        writeUInt16LE(localView, 6, 0);
        writeUInt16LE(localView, 8, 0);
        writeUInt16LE(localView, 10, 0);
        writeUInt16LE(localView, 12, 0);
        writeUInt32LE(localView, 14, fileCrc);
        writeUInt32LE(localView, 18, dataBytes.length);
        writeUInt32LE(localView, 22, dataBytes.length);
        writeUInt16LE(localView, 26, nameBytes.length);
        writeUInt16LE(localView, 28, 0);
        localHeader.set(nameBytes, 30);
        localParts.push(localHeader, dataBytes);

        const centralHeader = new Uint8Array(46 + nameBytes.length);
        const centralView = new DataView(centralHeader.buffer);
        writeUInt32LE(centralView, 0, 0x02014b50);
        writeUInt16LE(centralView, 4, 20);
        writeUInt16LE(centralView, 6, 20);
        writeUInt16LE(centralView, 8, 0);
        writeUInt16LE(centralView, 10, 0);
        writeUInt16LE(centralView, 12, 0);
        writeUInt16LE(centralView, 14, 0);
        writeUInt32LE(centralView, 16, fileCrc);
        writeUInt32LE(centralView, 20, dataBytes.length);
        writeUInt32LE(centralView, 24, dataBytes.length);
        writeUInt16LE(centralView, 28, nameBytes.length);
        writeUInt16LE(centralView, 30, 0);
        writeUInt16LE(centralView, 32, 0);
        writeUInt16LE(centralView, 34, 0);
        writeUInt16LE(centralView, 36, 0);
        writeUInt32LE(centralView, 38, 0);
        writeUInt32LE(centralView, 42, offset);
        centralHeader.set(nameBytes, 46);
        centralParts.push(centralHeader);

        offset += localHeader.length + dataBytes.length;
    });

    const centralDirectory = concatUint8Arrays(centralParts);
    const localSection = concatUint8Arrays(localParts);

    const eocd = new Uint8Array(22);
    const eocdView = new DataView(eocd.buffer);
    writeUInt32LE(eocdView, 0, 0x06054b50);
    writeUInt16LE(eocdView, 4, 0);
    writeUInt16LE(eocdView, 6, 0);
    writeUInt16LE(eocdView, 8, files.length);
    writeUInt16LE(eocdView, 10, files.length);
    writeUInt32LE(eocdView, 12, centralDirectory.length);
    writeUInt32LE(eocdView, 16, localSection.length);
    writeUInt16LE(eocdView, 20, 0);

    return concatUint8Arrays([localSection, centralDirectory, eocd]);
}

function downloadBytes(bytes, filename, mimeType) {
    const blob = new Blob([bytes], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportWorkbook(sheetEntries, fileLabel, options = {}) {
    if (!sheetEntries.length) {
        showToast("Chưa có dữ liệu để xuất file.");
        return;
    }

    const finalSheetEntries = [...sheetEntries];

    if (options.includeStaticSheet) {
        finalSheetEntries.push(buildStaticSheetEntry(sheetEntries));
    }

    const files = buildWorkbookFiles(finalSheetEntries);
    const zipBytes = createZipStore(files);
    const dateStamp = new Date().toISOString().slice(0, 10);
    const filename = `${sanitizeFileName(fileLabel)}-${dateStamp}.xlsx`;

    downloadBytes(
        zipBytes,
        filename,
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
}


function getUint16LE(bytes, offset) {
    return bytes[offset] | (bytes[offset + 1] << 8);
}

function getUint32LE(bytes, offset) {
    return (
        bytes[offset] |
        (bytes[offset + 1] << 8) |
        (bytes[offset + 2] << 16) |
        (bytes[offset + 3] << 24)
    ) >>> 0;
}

function decodeUtf8(bytes) {
    return new TextDecoder("utf-8").decode(bytes);
}

async function decompressZipEntry(data, method, fileName) {
    if (method === 0) return data;

    if (method === 8 && typeof DecompressionStream !== "undefined") {
        const formats = ["deflate-raw", "deflate"];

        for (const format of formats) {
            try {
                const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream(format));
                const arrayBuffer = await new Response(stream).arrayBuffer();
                return new Uint8Array(arrayBuffer);
            } catch (error) {
                // Try the next browser-supported deflate format.
            }
        }
    }

    throw new Error(
        `Không đọc được file nén trong Excel: ${fileName}. Hãy nhập file .xlsx được xuất trực tiếp từ web, hoặc dùng trình duyệt Chrome/Edge mới.`
    );
}

async function unzipXlsxEntries(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    const minEocdSize = 22;
    const maxCommentSize = 65535;
    const start = Math.max(0, bytes.length - minEocdSize - maxCommentSize);
    let eocdOffset = -1;

    for (let offset = bytes.length - minEocdSize; offset >= start; offset -= 1) {
        if (getUint32LE(bytes, offset) === 0x06054b50) {
            eocdOffset = offset;
            break;
        }
    }

    if (eocdOffset === -1) {
        throw new Error("File này không phải .xlsx hợp lệ hoặc đã bị lỗi.");
    }

    const entryCount = getUint16LE(bytes, eocdOffset + 10);
    const centralDirectoryOffset = getUint32LE(bytes, eocdOffset + 16);
    const entries = {};
    let offset = centralDirectoryOffset;

    for (let i = 0; i < entryCount; i += 1) {
        if (getUint32LE(bytes, offset) !== 0x02014b50) {
            throw new Error("Cấu trúc file Excel không hợp lệ.");
        }

        const method = getUint16LE(bytes, offset + 10);
        const compressedSize = getUint32LE(bytes, offset + 20);
        const fileNameLength = getUint16LE(bytes, offset + 28);
        const extraLength = getUint16LE(bytes, offset + 30);
        const commentLength = getUint16LE(bytes, offset + 32);
        const localHeaderOffset = getUint32LE(bytes, offset + 42);
        const fileNameBytes = bytes.slice(offset + 46, offset + 46 + fileNameLength);
        const fileName = decodeUtf8(fileNameBytes);

        if (getUint32LE(bytes, localHeaderOffset) !== 0x04034b50) {
            throw new Error(`Không đọc được sheet/file trong Excel: ${fileName}`);
        }

        const localFileNameLength = getUint16LE(bytes, localHeaderOffset + 26);
        const localExtraLength = getUint16LE(bytes, localHeaderOffset + 28);
        const dataStart = localHeaderOffset + 30 + localFileNameLength + localExtraLength;
        const compressedData = bytes.slice(dataStart, dataStart + compressedSize);
        entries[fileName] = await decompressZipEntry(compressedData, method, fileName);

        offset += 46 + fileNameLength + extraLength + commentLength;
    }

    return entries;
}

function getZipText(entries, path) {
    const bytes = entries[path];
    return bytes ? decodeUtf8(bytes) : "";
}

function parseXml(text, label) {
    const doc = new DOMParser().parseFromString(text, "application/xml");
    if (doc.getElementsByTagName("parsererror").length) {
        throw new Error(`Không đọc được XML trong file Excel: ${label}`);
    }
    return doc;
}

function getXmlElements(root, localName) {
    return Array.from(root.getElementsByTagNameNS("*", localName));
}

function firstXmlElement(root, localName) {
    return getXmlElements(root, localName)[0] || null;
}

function resolveZipPath(basePath, target) {
    if (!target) return "";
    if (target.startsWith("/")) return target.replace(/^\/+/, "");

    const parts = basePath.split("/").slice(0, -1);
    target.split("/").forEach((part) => {
        if (!part || part === ".") return;
        if (part === "..") {
            parts.pop();
            return;
        }
        parts.push(part);
    });

    return parts.join("/");
}

function getRelationshipId(element) {
    return (
        element.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id") ||
        element.getAttribute("r:id") ||
        element.getAttribute("id") ||
        ""
    );
}

function parseSharedStrings(entries) {
    const text = getZipText(entries, "xl/sharedStrings.xml");
    if (!text) return [];

    const doc = parseXml(text, "sharedStrings.xml");
    return getXmlElements(doc, "si").map((item) => getXmlElements(item, "t").map((node) => node.textContent || "").join(""));
}

function columnNameToIndex(cellRef) {
    const letters = String(cellRef || "").match(/[A-Z]+/i)?.[0] || "";
    let index = 0;

    letters.toUpperCase().split("").forEach((letter) => {
        index = index * 26 + (letter.charCodeAt(0) - 64);
    });

    return Math.max(0, index - 1);
}

function getCellValue(cell, sharedStrings) {
    const type = cell.getAttribute("t") || "";

    if (type === "inlineStr") {
        const inlineString = firstXmlElement(cell, "is");
        return inlineString ? inlineString.textContent || "" : "";
    }

    const valueElement = firstXmlElement(cell, "v");
    const rawValue = valueElement ? valueElement.textContent || "" : "";

    if (type === "s") {
        return sharedStrings[Number(rawValue)] || "";
    }

    if (type === "b") {
        return rawValue === "1";
    }

    const numericValue = Number(rawValue);
    return rawValue !== "" && Number.isFinite(numericValue) ? numericValue : rawValue;
}

function parseWorksheetRows(sheetXml, sharedStrings, label) {
    const doc = parseXml(sheetXml, label);
    const rowElements = getXmlElements(doc, "row");
    const rows = [];

    rowElements.forEach((rowElement) => {
        const rowIndex = Math.max(0, Number(rowElement.getAttribute("r") || rows.length + 1) - 1);
        const row = [];

        getXmlElements(rowElement, "c").forEach((cell) => {
            const cellIndex = columnNameToIndex(cell.getAttribute("r"));
            row[cellIndex] = getCellValue(cell, sharedStrings);
        });

        rows[rowIndex] = row;
    });

    return rows.filter((row) => Array.isArray(row) && row.some((cell) => normalizeName(cell) !== ""));
}

function parseWorkbookSheets(entries) {
    const workbookText = getZipText(entries, "xl/workbook.xml");
    const relsText = getZipText(entries, "xl/_rels/workbook.xml.rels");

    if (!workbookText || !relsText) {
        throw new Error("File Excel thiếu workbook hoặc danh sách sheet.");
    }

    const workbookDoc = parseXml(workbookText, "workbook.xml");
    const relsDoc = parseXml(relsText, "workbook.xml.rels");
    const relMap = new Map();

    getXmlElements(relsDoc, "Relationship").forEach((relationship) => {
        relMap.set(relationship.getAttribute("Id"), relationship.getAttribute("Target"));
    });

    const sharedStrings = parseSharedStrings(entries);

    return getXmlElements(workbookDoc, "sheet")
        .map((sheet) => {
            const relId = getRelationshipId(sheet);
            const target = relMap.get(relId);
            const path = resolveZipPath("xl/workbook.xml", target);
            const sheetXml = getZipText(entries, path);

            return {
                name: sheet.getAttribute("name") || "Sheet",
                path,
                rows: sheetXml ? parseWorksheetRows(sheetXml, sharedStrings, path) : [],
            };
        })
        .filter((sheet) => sheet.rows.length);
}

function normalizeHeaderText(value) {
    return getSearchableText(String(value || ""));
}

function parseScoreValue(value) {
    if (typeof value === "number") return Number(value.toFixed(2));

    const text = String(value ?? "").trim().replace(",", ".");
    if (!text) return 0;

    const score = Number(text);
    return Number.isFinite(score) ? Number(score.toFixed(2)) : 0;
}

function getPartLabelFromExcelHeader(value) {
    const raw = normalizeName(value);
    const normalized = normalizeHeaderText(raw);

    if (!normalized.startsWith("diem ") || normalized === "tong diem") return "";

    return normalizeName(raw.replace(/^\s*Điểm\s+/i, "").replace(/^\s*Diem\s+/i, "")) || raw;
}

function getCorrectPartLabelFromExcelHeader(value) {
    const raw = normalizeName(value);
    if (!raw.startsWith("__APP_CORRECT__")) return "";
    return normalizeName(raw.replace("__APP_CORRECT__", ""));
}

function readPartConfigMapFromSheetRows(rows) {
    const configMap = new Map();
    (rows || []).forEach((row) => {
        if (normalizeHeaderText(row?.[0] || "") !== "__app_part_config__") return;
        try {
            const parsed = JSON.parse(String(row?.[1] || "[]"));
            if (!Array.isArray(parsed)) return;
            parsed.forEach((part) => {
                const label = normalizeName(part.label);
                if (!label) return;
                configMap.set(getSearchableText(label), {
                    label,
                    maxQuestions: clampPositiveInteger(part.maxQuestions, 1),
                    maxPoints: clampPositiveNumber(part.maxPoints, 1),
                });
            });
        } catch (error) {
            console.warn("Cannot parse Excel part config", error.message);
        }
    });
    return configMap;
}

function buildCorrectAnswerIndexesFromExcel(header) {
    return header
        .map((cell, index) => ({ label: getCorrectPartLabelFromExcelHeader(cell), index }))
        .filter((item) => item.label);
}

function getCorrectAnswerIndexForPart(correctAnswerIndexes, partLabel) {
    const normalizedLabel = getSearchableText(partLabel);
    const item = correctAnswerIndexes.find((entry) => getSearchableText(entry.label) === normalizedLabel);
    return item ? item.index : -1;
}

function parseSemesterFromExcel(value) {
    const normalized = removeVietnameseTones(String(value || ""))
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();

    if (/(^|\s)(ii|2)($|\s)/.test(normalized) || normalized.includes("hoc ky ii") || normalized.includes("hk2")) {
        return "II";
    }

    return "I";
}

function findHeaderIndex(rows) {
    return rows.findIndex((row) => {
        const headers = row.map(normalizeHeaderText);
        return headers.includes("ho va ten") && headers.includes("tong diem");
    });
}

function getExcelColumnIndexes(header) {
    const indexes = {
        school: -1,
        grade: -1,
        className: -1,
        skill: -1,
        test: -1,
        semester: -1,
        fullName: -1,
        examDate: -1,
        status: -1,
        makeup: -1,
        total: -1,
    };

    header.forEach((cell, index) => {
        const name = normalizeHeaderText(cell);
        if (name === "truong") indexes.school = index;
        if (name === "khoi") indexes.grade = index;
        if (name === "lop") indexes.className = index;
        if (name === "ky nang") indexes.skill = index;
        if (name === "ten bai lam") indexes.test = index;
        if (name === "hoc ky") indexes.semester = index;
        if (name === "ho va ten") indexes.fullName = index;
        if (name === "ngay lam bai" || name === "ngay lam") indexes.examDate = index;
        if (name === "tinh trang" || name === "trang thai") indexes.status = index;
        if (name === "da lam bu") indexes.makeup = index;
        if (name === "tong diem" || name.startsWith("trung binh") || name.startsWith("tb ")) indexes.total = index;
    });

    return indexes;
}

function buildPartDefinitionsFromExcel(header, dataRows, partConfigMap = new Map()) {
    return header
        .map((cell, index) => ({ label: getPartLabelFromExcelHeader(cell), index }))
        .filter((item) => item.label)
        .map((item) => {
            const configured = partConfigMap.get(getSearchableText(item.label));
            if (configured) {
                return {
                    ...item,
                    maxPoints: configured.maxPoints,
                    maxQuestions: configured.maxQuestions,
                };
            }

            const maxImportedScore = Math.max(...dataRows.map((row) => parseScoreValue(row[item.index])), 0);
            const safeMaxPoints = maxImportedScore > 0 ? Number(maxImportedScore.toFixed(2)) : 1;

            return {
                ...item,
                maxPoints: safeMaxPoints,
                maxQuestions: Math.max(1, Math.round(safeMaxPoints)),
            };
        });
}

function findOrCreateSchoolFromImport(schoolName) {
    const safeName = normalizeName(schoolName) || "Trường nhập từ Excel";
    let school = state.data.schools.find((item) => getSearchableText(item.name) === getSearchableText(safeName));

    if (!school) {
        school = {
            id: createId("school"),
            name: safeName,
            grades: {},
            classConfigs: {},
        };
        state.data.schools.push(school);
    }

    ensureSchoolGradeStructure(school);
    return school;
}

function ensureImportedClassConfig(school, grade, className) {
    const safeGrade = normalizeGradeInput(grade) || "6";
    const safeClassName = normalizeName(className) || `${safeGrade}A`;

    ensureSchoolGradeStructure(school);

    if (!school.grades[safeGrade]) {
        school.grades[safeGrade] = [];
    }

    if (!school.grades[safeGrade].some((item) => getSearchableText(item) === getSearchableText(safeClassName))) {
        school.grades[safeGrade].push(safeClassName);
        school.grades[safeGrade].sort((a, b) => collator.compare(a, b));
    }

    return {
        grade: safeGrade,
        className: safeClassName,
        config: ensureClassConfigForSchool(school, safeGrade, safeClassName),
    };
}

function findOrCreateSkillFromImport(config, skillName, partDefinitions, test, semester) {
    const safeSkillName = normalizeName(skillName) || "Imported";
    const safeSemester = normalizeSemester(semester, normalizeSemester(test?.semester, getSelectedSemester()));
    let skill = (config.skills || []).find((item) =>
        getSearchableText(item.name) === getSearchableText(safeSkillName) &&
        item.testId === test.id &&
        normalizeSemester(item.semester, safeSemester) === safeSemester
    );

    if (!skill) {
        skill = assignSkillToTest({
            id: createId("skill_import"),
            name: safeSkillName,
            parts: [],
        }, test, safeSemester);
        config.skills.push(skill);
    }

    if (!Array.isArray(skill.parts)) {
        skill.parts = [];
    }

    partDefinitions.forEach((partDefinition) => {
        const existingPart = skill.parts.find(
            (part) => getSearchableText(part.label) === getSearchableText(partDefinition.label)
        );

        if (!existingPart) {
            skill.parts.push({
                id: createId("part"),
                label: partDefinition.label,
                maxQuestions: partDefinition.maxQuestions,
                maxPoints: partDefinition.maxPoints,
            });
        } else {
            existingPart.maxQuestions = partDefinition.maxQuestions || existingPart.maxQuestions || 1;
            existingPart.maxPoints = partDefinition.maxPoints || existingPart.maxPoints || 1;
        }
    });

    return skill;
}

function findOrCreateTestFromImport(config, testName, semester = getSelectedSemester()) {
    const safeTestName = normalizeName(testName) || "Bài kiểm tra 1";
    const safeSemester = normalizeSemester(semester, getSelectedSemester());
    let test = (config.tests || []).find((item) => testsHaveSameNameAndSemester(item, safeTestName, safeSemester));

    if (!test) {
        test = makeTest(safeTestName, safeSemester);
        config.tests.push(test);
        config.tests.sort((a, b) => collator.compare(a.name, b.name));
    }

    test.semester = safeSemester;
    if (!test.examDate) test.examDate = "";
    test.coefficient = normalizeCoefficient(test.coefficient || 1);
    return test;
}

function getPartIdByLabel(skill, label) {
    const part = skill.parts.find((item) => getSearchableText(item.label) === getSearchableText(label));
    return part?.id || "";
}

function upsertImportedRecord(recordKey, record) {
    if (!Array.isArray(state.data.records[recordKey])) {
        state.data.records[recordKey] = [];
    }

    const bucket = state.data.records[recordKey];
    const duplicateIndex = bucket.findIndex(
        (item) =>
            getSearchableText(item.fullName) === getSearchableText(record.fullName) &&
            String(item.semester || "I") === String(record.semester || "I") &&
            (item.testId === record.testId || getSearchableText(item.testName || "") === getSearchableText(record.testName || ""))
    );

    if (duplicateIndex !== -1) {
        record.id = bucket[duplicateIndex].id || record.id;
        bucket[duplicateIndex] = { ...bucket[duplicateIndex], ...record };
        return "updated";
    }

    bucket.push(record);
    return "added";
}

function getValueFromMetadataLine(line, label) {
    const normalizedLabel = removeVietnameseTones(label).toLowerCase();
    const parts = String(line || "").split(/[·|]/);
    for (const part of parts) {
        const pair = part.split(":");
        if (pair.length < 2) continue;
        const key = removeVietnameseTones(pair[0]).toLowerCase().trim();
        if (key === normalizedLabel) return normalizeName(pair.slice(1).join(":"));
    }
    return "";
}

function getTestNameFromMetadataLine(line, fallback = "") {
    const value = getValueFromMetadataLine(line, "bai lam") || getValueFromMetadataLine(line, "ten bai lam") || fallback;
    return normalizeName(String(value || "").replace(/\s*(?:[·|]|\s+-\s+)\s*Học\s*kỳ\s*:?\s*(I{1,2}|1|2).*$/i, ""));
}

function parseSemesterFromMetadataLine(line, fallback = "I") {
    const explicitValue = getValueFromMetadataLine(line, "hoc ky");
    return parseSemesterFromExcel(explicitValue || line || fallback);
}


function getGradeFromMetadataLine(line) {
    const normalized = removeVietnameseTones(String(line || "")).toLowerCase();
    const match = normalized.match(/khoi\s*:?\s*(\d+)/);
    return match ? String(Number(match[1])) : "";
}

function parseAppContextJson(value) {
    try {
        const parsed = JSON.parse(String(value || "{}"));
        return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
        return {};
    }
}

function isExcelGroupContextRow(row) {
    return normalizeHeaderText(row?.[0] || "") === "__app_group_context__";
}


function readMetadataFromSheetRows(rows) {
    const metadata = {
        schoolName: "",
        grade: "",
        className: "",
        skillName: "",
        testName: "",
        semester: "I",
        examDate: "",
        coefficient: 1,
    };
    let lastGroupContextCameFromHiddenMetadata = false;

    rows.forEach((row) => {
        const text = normalizeName(row?.[0] || "");
        const normalized = normalizeHeaderText(text);
        if (normalized === "__app_sheet_context__") {
            const context = parseAppContextJson(row?.[1]);
            metadata.schoolName = normalizeName(context.schoolName) || metadata.schoolName;
            metadata.grade = normalizeGradeInput(context.grade) || metadata.grade;
            metadata.className = normalizeName(context.className) || metadata.className;
            metadata.skillName = normalizeName(context.skillName) || metadata.skillName;
            return;
        }
        if (isExcelGroupContextRow(row)) {
            const context = parseAppContextJson(row?.[1]);
            metadata.testName = normalizeName(context.testName) || metadata.testName;
            metadata.semester = normalizeSemester(context.semester, metadata.semester);
            metadata.examDate = normalizeDateValue(context.examDate || metadata.examDate);
            metadata.coefficient = normalizeCoefficient(context.coefficient || metadata.coefficient || 1);
            lastGroupContextCameFromHiddenMetadata = true;
            return;
        }
        if (normalized.startsWith("truong:")) {
            metadata.schoolName = getValueFromMetadataLine(text, "truong") || text.replace(/^\s*Trường\s*:\s*/i, "");
        }
        if (normalized.startsWith("khoi") || normalized.includes(" lop:") || normalized.includes(" ky nang:")) {
            metadata.grade = getValueFromMetadataLine(text, "khoi") || getGradeFromMetadataLine(text) || metadata.grade;
            metadata.className = getValueFromMetadataLine(text, "lop") || metadata.className;
            metadata.skillName = getValueFromMetadataLine(text, "ky nang") || metadata.skillName;
        }
        if (normalized.startsWith("bai lam:") || normalized.startsWith("ten bai lam:")) {
            // Nếu có dòng metadata ẩn ngay phía trước thì ưu tiên metadata ẩn.
            // Nếu file Excel đến từ người khác không có metadata ẩn, app sẽ đọc trực tiếp dòng heading:
            // "Bài làm: ... · Học kỳ: I/II" để nhận biết học kỳ.
            if (!lastGroupContextCameFromHiddenMetadata) {
                metadata.testName = getTestNameFromMetadataLine(text, metadata.testName);
                metadata.semester = parseSemesterFromMetadataLine(text, metadata.semester);
                metadata.examDate = normalizeDateValue(getValueFromMetadataLine(text, "ngay lam bai") || metadata.examDate);
                metadata.coefficient = normalizeCoefficient(getValueFromMetadataLine(text, "he so") || metadata.coefficient || 1);
            }
            lastGroupContextCameFromHiddenMetadata = false;
        } else if (normalized && !normalized.startsWith("__app_")) {
            lastGroupContextCameFromHiddenMetadata = false;
        }
    });

    return metadata;
}

function isExcelScoreHeaderRow(row) {
    const headers = (row || []).map(normalizeHeaderText);
    return headers.includes("ho va ten") && (
        headers.includes("tong diem") ||
        headers.some((header) => header.startsWith("trung binh") || header.startsWith("tb "))
    );
}

function isExcelGroupTitleRow(row) {
    const firstCellText = normalizeHeaderText(row?.[0] || "");
    return firstCellText.startsWith("bai lam:") || firstCellText.startsWith("ten bai lam:");
}

function isExcelMetadataOnlyRow(row) {
    const firstCellText = normalizeHeaderText(row?.[0] || "");
    return firstCellText.startsWith("__app_") || (row.length === 1 && (
        firstCellText === "bang diem" ||
        firstCellText.startsWith("truong:") ||
        firstCellText.startsWith("khoi")
    ));
}

function collectTableDataRows(rows, startIndex) {
    const dataRows = [];
    for (let index = startIndex; index < rows.length; index += 1) {
        const row = rows[index] || [];
        if (isExcelScoreHeaderRow(row) || isExcelGroupTitleRow(row) || isExcelMetadataOnlyRow(row)) break;
        dataRows.push(row);
    }
    return dataRows;
}

function collectStatisticItemsFromSheet(sheet) {
    if (normalizeHeaderText(sheet.name) === "static") return [];

    const items = [];
    const sheetMeta = readMetadataFromSheetRows(sheet.rows || []);
    let currentTestName = sheetMeta.testName || "";
    let currentSemester = sheetMeta.semester || "I";
    let currentExamDate = sheetMeta.examDate || "";
    let currentCoefficient = normalizeCoefficient(sheetMeta.coefficient || 1);
    let lastGroupContextCameFromHiddenMetadata = false;

    (sheet.rows || []).forEach((row, rowIndex) => {
        if (isExcelGroupContextRow(row)) {
            const context = parseAppContextJson(row?.[1]);
            currentTestName = normalizeName(context.testName) || currentTestName;
            currentSemester = normalizeSemester(context.semester, currentSemester);
            currentExamDate = normalizeDateValue(context.examDate || currentExamDate);
            currentCoefficient = normalizeCoefficient(context.coefficient || currentCoefficient || 1);
            lastGroupContextCameFromHiddenMetadata = true;
            return;
        }
        if (isExcelGroupTitleRow(row)) {
            const text = normalizeName(row?.[0] || "");
            if (!lastGroupContextCameFromHiddenMetadata) {
                currentTestName = getTestNameFromMetadataLine(text, currentTestName);
                currentSemester = parseSemesterFromMetadataLine(text, currentSemester);
                currentExamDate = normalizeDateValue(getValueFromMetadataLine(text, "ngay lam bai") || currentExamDate);
                currentCoefficient = normalizeCoefficient(getValueFromMetadataLine(text, "he so") || currentCoefficient || 1);
            }
            lastGroupContextCameFromHiddenMetadata = false;
            return;
        }

        if (!isExcelScoreHeaderRow(row)) {
            lastGroupContextCameFromHiddenMetadata = false;
            return;
        }

        const header = row;
        const indexes = getExcelColumnIndexes(header);
        const tableRows = collectTableDataRows(sheet.rows || [], rowIndex + 1);
        if (indexes.fullName === -1 || indexes.total === -1) return;

        tableRows.forEach((dataRow) => {
            const fullName = normalizeName(dataRow[indexes.fullName]);
            const total = parseScoreValue(dataRow[indexes.total]);
            if (!fullName || !Number.isFinite(total)) return;
            items.push({
                source: sheet.sheetName || sheet.name,
                schoolName: sheetMeta.schoolName,
                grade: sheetMeta.grade,
                className: sheetMeta.className,
                skillName: sheetMeta.skillName || sheet.meta?.skill?.name || sheet.name,
                fullName,
                testName: indexes.test === -1 ? currentTestName : dataRow[indexes.test] || currentTestName,
                semester: indexes.semester === -1 ? (SEMESTER_LABELS[currentSemester] || currentSemester) : dataRow[indexes.semester] || (SEMESTER_LABELS[currentSemester] || currentSemester),
                total: Number(total.toFixed(2)),
            });
        });
    });

    return items;
}

function parseAbsentFromStatus(value) {
    const text = getSearchableText(value);
    return text.includes("vang");
}

function parseMakeupFromStatus(value) {
    const text = getSearchableText(value);
    return text.includes("da lam bu") || (text.includes("lam bu") && !text.includes("chua"));
}

function importSheetRowsFromExcel(sheet) {
    if (normalizeHeaderText(sheet.name) === "static") {
        return { added: 0, updated: 0, firstSelection: null };
    }

    const rows = sheet.rows || [];
    const sheetMeta = readMetadataFromSheetRows(rows);
    let currentTestName = sheetMeta.testName || "";
    let currentSemester = sheetMeta.semester || "I";
    let currentExamDate = sheetMeta.examDate || "";
    let currentCoefficient = normalizeCoefficient(sheetMeta.coefficient || 1);
    let lastGroupContextCameFromHiddenMetadata = false;
    let added = 0;
    let updated = 0;
    let firstSelection = null;

    rows.forEach((row, rowIndex) => {
        if (isExcelGroupContextRow(row)) {
            const context = parseAppContextJson(row?.[1]);
            currentTestName = normalizeName(context.testName) || currentTestName;
            currentSemester = normalizeSemester(context.semester, currentSemester);
            currentExamDate = normalizeDateValue(context.examDate || currentExamDate);
            currentCoefficient = normalizeCoefficient(context.coefficient || currentCoefficient || 1);
            lastGroupContextCameFromHiddenMetadata = true;
            return;
        }
        if (isExcelGroupTitleRow(row)) {
            const text = normalizeName(row?.[0] || "");
            if (!lastGroupContextCameFromHiddenMetadata) {
                currentTestName = getTestNameFromMetadataLine(text, currentTestName);
                currentSemester = parseSemesterFromMetadataLine(text, currentSemester);
                currentExamDate = normalizeDateValue(getValueFromMetadataLine(text, "ngay lam bai") || currentExamDate);
                currentCoefficient = normalizeCoefficient(getValueFromMetadataLine(text, "he so") || currentCoefficient || 1);
            }
            lastGroupContextCameFromHiddenMetadata = false;
            return;
        }

        if (!isExcelScoreHeaderRow(row)) {
            lastGroupContextCameFromHiddenMetadata = false;
            return;
        }

        const header = row;
        const dataRows = collectTableDataRows(rows, rowIndex + 1);
        const indexes = getExcelColumnIndexes(header);
        const partConfigMap = readPartConfigMapFromSheetRows(rows);
        const partDefinitions = buildPartDefinitionsFromExcel(header, dataRows, partConfigMap);
        const correctAnswerIndexes = buildCorrectAnswerIndexesFromExcel(header);

        if (indexes.fullName === -1 || indexes.total === -1 || !partDefinitions.length) return;

        dataRows.forEach((dataRow) => {
            const fullName = normalizeName(dataRow[indexes.fullName]);
            if (!fullName) return;

            const schoolName = indexes.school === -1 ? sheetMeta.schoolName : dataRow[indexes.school];
            const gradeValue = indexes.grade === -1 ? sheetMeta.grade : dataRow[indexes.grade];
            const classValue = indexes.className === -1 ? sheetMeta.className : dataRow[indexes.className];
            const skillValue = indexes.skill === -1 ? sheetMeta.skillName || sheet.name : dataRow[indexes.skill];
            const testValue = indexes.test === -1 ? currentTestName || "Bài kiểm tra 1" : dataRow[indexes.test];
            const semester = indexes.semester === -1 ? currentSemester : parseSemesterFromExcel(dataRow[indexes.semester]);

            const school = findOrCreateSchoolFromImport(schoolName);
            const importedClass = ensureImportedClassConfig(school, gradeValue || "6", classValue || "");
            ensureRosterStudent(importedClass.config, fullName);
            const test = findOrCreateTestFromImport(importedClass.config, testValue || "Bài kiểm tra 1", semester);
            if (currentExamDate) test.examDate = currentExamDate;
            test.coefficient = normalizeCoefficient(currentCoefficient || test.coefficient || 1);
            const skill = findOrCreateSkillFromImport(importedClass.config, skillValue, partDefinitions, test, semester);

            const scores = {};
            const answers = {};
            partDefinitions.forEach((partDefinition) => {
                const partId = getPartIdByLabel(skill, partDefinition.label);
                if (!partId) return;

                const score = parseScoreValue(dataRow[partDefinition.index]);
                scores[partId] = score;

                const part = skill.parts.find((item) => item.id === partId);
                const correctIndex = getCorrectAnswerIndexForPart(correctAnswerIndexes, partDefinition.label);
                if (correctIndex !== -1 && dataRow[correctIndex] !== undefined && dataRow[correctIndex] !== "") {
                    answers[partId] = clampInteger(dataRow[correctIndex], 0, part?.maxQuestions || partDefinition.maxQuestions);
                } else {
                    answers[partId] = estimateCorrectFromScore(score, part || partDefinition);
                }
            });

            const totalFromFile = parseScoreValue(dataRow[indexes.total]);
            const totalFromParts = Object.values(scores).reduce((sum, score) => sum + Number(score || 0), 0);
            const statusText = indexes.status === -1 ? "" : normalizeName(dataRow[indexes.status]);
            const makeupText = indexes.makeup === -1 ? "" : normalizeName(dataRow[indexes.makeup]);
            const isAbsent = parseAbsentFromStatus(statusText);
            const makeupDone = parseMakeupFromStatus(statusText) || parseMakeupFromStatus(makeupText);
            const record = {
                id: createId("student"),
                fullName,
                schoolId: school.id,
                schoolName: school.name,
                grade: importedClass.grade,
                className: importedClass.className,
                skillId: skill.id,
                skillName: skill.name,
                testId: test.id,
                testName: test.name,
                semester: test.semester,
                testCoefficient: normalizeCoefficient(test.coefficient),
                answers,
                scores,
                total: Number((totalFromFile || totalFromParts).toFixed(2)),
                examDate: test.examDate || (indexes.examDate === -1 ? "" : normalizeDateValue(dataRow[indexes.examDate])),
                isAbsent,
                makeupDone: isAbsent ? makeupDone : false,
                statusText: getStatusLabel({ isAbsent, makeupDone }),
                scoreMode: "manual",
                importedFromExcel: true,
                updatedAt: new Date().toISOString(),
            };

            const classKey = getClassKey(school.id, importedClass.grade, importedClass.className);
            const recordKey = getRecordKey(classKey, skill.id);
            const result = upsertImportedRecord(recordKey, record);

            if (result === "updated") updated += 1;
            else added += 1;

            if (!firstSelection) {
                firstSelection = {
                    schoolId: school.id,
                    grade: importedClass.grade,
                    className: importedClass.className,
                    skillId: skill.id,
                    testId: test.id,
                    semester: test.semester,
                };
            }
        });
    });

    return { added, updated, firstSelection };
}

async function importWorkbookFromExcel(file) {
    const arrayBuffer = await file.arrayBuffer();
    const entries = await unzipXlsxEntries(arrayBuffer);
    const sheets = parseWorkbookSheets(entries);

    let added = 0;
    let updated = 0;
    let firstSelection = null;

    sheets.forEach((sheet) => {
        const result = importSheetRowsFromExcel(sheet);
        added += result.added;
        updated += result.updated;
        if (!firstSelection && result.firstSelection) firstSelection = result.firstSelection;
    });

    if (!added && !updated) {
        throw new Error("Không tìm thấy bảng điểm đúng format export của app trong file Excel này.");
    }

    if (firstSelection) {
        state.selectedSchoolId = firstSelection.schoolId;
        state.selectedGrade = firstSelection.grade;
        state.selectedClass = firstSelection.className;
        state.selectedSkillId = firstSelection.skillId;
        state.selectedTestId = firstSelection.testId;
        state.selectedSemester = firstSelection.semester;
    }

    ensureValidSelection();
    saveState();
    resetForm(false);
    renderAll();

    return { added, updated };
}

async function importExcelFiles(files) {
    const validFiles = Array.from(files || []).filter((file) => file.name.toLowerCase().endsWith(".xlsx"));
    if (!validFiles.length) {
        showToast("Vui lòng chọn hoặc kéo thả file Excel định dạng .xlsx.");
        return;
    }
    const shouldImport = window.confirm(
        `Nhập ${validFiles.length} file Excel sẽ thêm/cập nhật dữ liệu vào app. Bạn muốn tiếp tục?`
    );
    if (!shouldImport) return;

    let totalAdded = 0;
    let totalUpdated = 0;
    let failed = 0;

    for (const file of validFiles) {
        try {
            showToast(`Đang nhập Excel: ${file.name}`);
            const result = await importWorkbookFromExcel(file);
            totalAdded += result.added;
            totalUpdated += result.updated;
        } catch (error) {
            console.error(error);
            failed += 1;
        }
    }

    const failedText = failed ? `, lỗi ${failed} file` : "";
    showToast(`Đã nhập ${validFiles.length - failed}/${validFiles.length} file: thêm ${totalAdded}, cập nhật ${totalUpdated}${failedText}.`);
}

async function handleExcelDrop(event) {
    event.preventDefault();
    await importExcelFiles(event.dataTransfer?.files || []);
}

async function handleImportExcel(event) {
    const selectedFiles = Array.from(event.target.files || []);
    event.target.value = "";
    await importExcelFiles(selectedFiles);
}


function getTrashTypeLabel(item) {
    if (item.entityType === "student-record") return "Điểm học sinh";
    if (item.entityType === "class-metadata") return "Lớp";
    if (item.entityType === "test-metadata") return "Bài làm";
    return "Metadata";
}

function isTrashItemVisible(item) {
    const typeFilter = elements.restoreTypeFilter?.value || "all";
    if (typeFilter === "student-record" && item.entityType !== "student-record") return false;
    if (typeFilter === "metadata" && item.entityType === "student-record") return false;

    const keyword = getSearchableText(elements.restoreSearchInput?.value || "");
    if (!keyword) return true;
    const context = item.context || {};
    const haystack = getSearchableText([
        item.entityType,
        item.reason,
        context.schoolName,
        context.grade,
        context.className,
        context.skillName,
        context.semester,
        context.testName,
        context.fullName,
        context.total,
    ].filter(Boolean).join(" "));
    return haystack.includes(keyword);
}

function renderTrashTable() {
    const visibleItems = restoreCenterTrashItems.filter(isTrashItemVisible);
    elements.trashCountBadge.textContent = `${visibleItems.length} mục`;

    if (!visibleItems.length) {
        elements.trashTableBody.innerHTML = '<tr><td colspan="7" class="empty-state">Không có dữ liệu phù hợp để restore.</td></tr>';
        return;
    }

    elements.trashTableBody.innerHTML = visibleItems.map((item) => {
        const context = item.context || {};
        const isRecord = item.entityType === "student-record";
        const typeClass = isRecord ? "record" : "metadata";
        return `
            <tr>
                <td class="numeric"><input type="checkbox" class="trash-select" value="${escapeHtml(item.trashId)}" /></td>
                <td>${escapeHtml(formatDateTime(item.deletedAt))}</td>
                <td><span class="type-pill ${typeClass}">${escapeHtml(getTrashTypeLabel(item))}</span></td>
                <td>
                    <div class="restore-context">
                        <span class="context-main">${escapeHtml(context.schoolName || "")}</span>
                        <span class="context-sub">${escapeHtml(getContextText(context))}</span>
                    </div>
                </td>
                <td>${escapeHtml(context.fullName || "—")}</td>
                <td class="numeric">${context.total !== undefined && context.total !== null ? formatScore(context.total) : "—"}</td>
                <td>${escapeHtml(item.reason || "")}</td>
            </tr>
        `;
    }).join("");
}

function formatBytes(bytes) {
    const num = Number(bytes || 0);
    if (num < 1024) return `${num} B`;
    if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
    return `${(num / 1024 / 1024).toFixed(1)} MB`;
}

function renderBackupList() {
    elements.backupCountBadge.textContent = `${restoreCenterBackups.length} bản`;
    if (!restoreCenterBackups.length) {
        elements.backupList.innerHTML = '<div class="empty-state">Chưa có backup nào.</div>';
        return;
    }

    elements.backupList.innerHTML = restoreCenterBackups.map((backup) => `
        <div class="backup-item">
            <div>
                <div class="backup-title">${escapeHtml(backup.name)}</div>
                <div class="backup-meta">${escapeHtml(backup.type)} · ${escapeHtml(formatDateTime(backup.createdAt))} · ${escapeHtml(formatBytes(backup.sizeBytes))}</div>
            </div>
            <button type="button" class="icon-btn" data-backup-id="${escapeHtml(backup.id)}">Restore full</button>
        </div>
    `).join("");
}

async function loadRestoreCenterData() {
    try {
        const [trashResult, backupsResult] = await Promise.all([
            apiRequest("/api/trash"),
            apiRequest("/api/backups"),
        ]);
        restoreCenterTrashItems = Array.isArray(trashResult.items) ? trashResult.items : [];
        restoreCenterBackups = Array.isArray(backupsResult.backups) ? backupsResult.backups : [];
        renderTrashTable();
        renderBackupList();
        if (elements.restoreDataInfo) {
            elements.restoreDataInfo.textContent = "Chọn từng dòng hoặc lọc theo học sinh/lớp/bài làm để restore linh hoạt.";
        }
    } catch (error) {
        console.error(error);
        showToast("Không tải được Backup / Restore Center. Hãy kiểm tra SQLite Server.");
    }
}

async function openRestoreCenter() {
    if (!state.storageAvailable) {
        showToast("Cần chạy SQLite Server để dùng Backup / Restore.");
        return;
    }
    elements.restoreModal.classList.remove("hidden");
    elements.restoreModal.setAttribute("aria-hidden", "false");
    await loadRestoreCenterData();
}

function closeRestoreCenter() {
    elements.restoreModal.classList.add("hidden");
    elements.restoreModal.setAttribute("aria-hidden", "true");
}

function getSelectedTrashIds() {
    return Array.from(elements.trashTableBody.querySelectorAll(".trash-select:checked")).map((checkbox) => checkbox.value);
}

function selectVisibleTrashItems() {
    elements.trashTableBody.querySelectorAll(".trash-select").forEach((checkbox) => {
        checkbox.checked = true;
    });
}

function clearTrashSelection() {
    elements.trashTableBody.querySelectorAll(".trash-select").forEach((checkbox) => {
        checkbox.checked = false;
    });
}

async function restoreSelectedTrashItems() {
    const ids = getSelectedTrashIds();
    if (!ids.length) {
        showToast("Hãy chọn ít nhất một dữ liệu cần restore.");
        return;
    }

    const selectedItems = restoreCenterTrashItems.filter((item) => ids.includes(item.trashId));
    const ok = window.confirm(`Restore ${selectedItems.length} mục đã chọn?`);
    if (!ok) return;

    let restored = 0;
    selectedItems.forEach((item) => {
        if (item.entityType === "student-record") {
            if (restoreRecordTrashItem(item)) restored += 1;
        } else if (restoreMetadataTrashItem(item)) {
            restored += 1;
        }
    });

    ensureTestsFromRecords();
    ensureValidSelection();
    saveState();
    await flushPendingSave("restore selected trash");

    try {
        await apiRequest("/api/trash/mark-restored", {
            method: "POST",
            body: JSON.stringify({ trashIds: ids }),
        });
    } catch (error) {
        console.warn(error.message);
    }

    resetForm(false);
    renderAll();
    await loadRestoreCenterData();
    showToast(`Đã restore ${restored} mục.`);
}

async function createManualBackup() {
    try {
        await flushPendingSave("manual backup preparation");
        await apiRequest("/api/backups/manual", {
            method: "POST",
            body: JSON.stringify({ reason: "manual backup from app" }),
        });
        await loadRestoreCenterData();
        showToast("Đã tạo backup thủ công.");
    } catch (error) {
        console.error(error);
        showToast("Không tạo được backup thủ công.");
    }
}

async function restoreFullBackup(backupId) {
    const backup = restoreCenterBackups.find((item) => item.id === backupId);
    if (!backup) return;
    const ok = window.confirm(
        `Restore toàn bộ dữ liệu từ backup này?\n\n${backup.name}\n${formatDateTime(backup.createdAt)}\n\nDữ liệu hiện tại sẽ được backup thêm trước khi restore.`
    );
    if (!ok) return;

    try {
        await apiRequest("/api/backups/restore", {
            method: "POST",
            body: JSON.stringify({ id: backupId }),
        });
        await loadState();
        resetForm(false);
        renderAll();
        await loadRestoreCenterData();
        showToast("Đã restore toàn bộ dữ liệu từ backup.");
    } catch (error) {
        console.error(error);
        showToast(error.message || "Không restore được backup.");
    }
}

function bindEvents() {
    elements.schoolSelect.addEventListener("change", (event) => {
        state.selectedSchoolId = event.target.value;
        state.selectedClass = "";
        state.selectedSkillId = "";
        state.selectedTestId = "";
        ensureValidSelection();
        saveState();
        resetForm(false);
        renderAll();
    });

    elements.gradeSelect.addEventListener("change", (event) => {
        state.selectedGrade = event.target.value;
        state.selectedClass = "";
        state.selectedSkillId = "";
        state.selectedTestId = "";
        ensureValidSelection();
        saveState();
        resetForm(false);
        renderAll();
    });

    elements.classSelect.addEventListener("change", (event) => {
        state.selectedClass = event.target.value;
        state.selectedSkillId = "";
        state.selectedTestId = "";
        ensureValidSelection();
        saveState();
        resetForm(false);
        renderAll();
    });

    elements.skillSelect.addEventListener("change", (event) => {
        state.selectedSkillId = event.target.value;
        ensureValidSelection();
        saveState();
        resetForm(false);
        renderAll();
    });

    elements.semesterSelect.addEventListener("change", (event) => {
        state.selectedSemester = event.target.value;
        state.scoreViewSemester = event.target.value;
        ensureValidSelection();
        saveState();
        renderAll({ keepForm: true });
    });

    elements.testSelect.addEventListener("change", (event) => {
        state.selectedTestId = event.target.value;
        state.scoreSheetTestId = event.target.value;
        ensureValidSelection();
        saveState();
        renderAll({ keepForm: true });
    });

    elements.addSchoolBtn.addEventListener("click", addSchool);
    elements.deleteSchoolBtn.addEventListener("click", deleteSchool);
    elements.addGradeBtn.addEventListener("click", addGrade);
    elements.editGradeBtn.addEventListener("click", editGrade);
    elements.deleteGradeBtn.addEventListener("click", deleteGrade);
    elements.addClassBtn.addEventListener("click", addClass);
    elements.deleteClassBtn.addEventListener("click", deleteClass);
    elements.addRosterStudentBtn?.addEventListener("click", addRosterStudent);
    elements.importRosterBtn?.addEventListener("click", importRosterStudents);
    elements.importRosterExcelInput?.addEventListener("change", handleImportRosterExcel);
    elements.rosterList?.addEventListener("click", handleRosterListClick);
    elements.clearRosterBtn?.addEventListener("click", clearRosterStudents);
    elements.saveAllRosterScoresBtn?.addEventListener("click", saveAllRosterScoreRows);
    elements.addSkillBtn.addEventListener("click", addSkill);
    elements.deleteSkillBtn.addEventListener("click", deleteSkill);
    elements.addTestBtn.addEventListener("click", addTest);
    elements.editTestBtn.addEventListener("click", editTest);
    elements.deleteTestBtn.addEventListener("click", deleteTest);
    elements.addPartBtn.addEventListener("click", addPart);

    elements.openRestoreCenterBtn.addEventListener("click", openRestoreCenter);
    elements.closeRestoreCenterBtn.addEventListener("click", closeRestoreCenter);
    elements.refreshRestoreCenterBtn.addEventListener("click", loadRestoreCenterData);
    elements.createManualBackupBtn.addEventListener("click", createManualBackup);
    elements.selectVisibleTrashBtn.addEventListener("click", selectVisibleTrashItems);
    elements.clearTrashSelectionBtn.addEventListener("click", clearTrashSelection);
    elements.restoreSelectedTrashBtn.addEventListener("click", restoreSelectedTrashItems);
    elements.restoreSearchInput.addEventListener("input", renderTrashTable);
    elements.restoreTypeFilter.addEventListener("change", renderTrashTable);
    elements.backupList.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-backup-id]");
        if (!button) return;
        restoreFullBackup(button.dataset.backupId);
    });
    elements.restoreModal.addEventListener("click", (event) => {
        if (event.target === elements.restoreModal) closeRestoreCenter();
    });

    elements.studentName.addEventListener("input", scheduleDraftSave);
    elements.examDateInput?.addEventListener("input", updateSelectedTestFromInputs);
    elements.examDateInput?.addEventListener("change", updateSelectedTestFromInputs);
    elements.scoreCoefficientInput?.addEventListener("change", updateSelectedTestFromInputs);
    elements.absentCheckbox?.addEventListener("change", () => {
        if (elements.makeupCheckbox) {
            elements.makeupCheckbox.disabled = !elements.absentCheckbox.checked;
            if (!elements.absentCheckbox.checked) elements.makeupCheckbox.checked = false;
        }
        scheduleDraftSave();
    });
    elements.makeupCheckbox?.addEventListener("change", scheduleDraftSave);

    elements.partScoreList.addEventListener("input", (event) => {
        if (event.target.matches("input[data-score-part-id]")) {
            updateComputedScores();
            scheduleDraftSave();
        }
    });

    elements.partScoreList.addEventListener("blur", (event) => {
        if (!event.target.matches("input[data-score-part-id]")) return;
        const partId = event.target.dataset.scorePartId;
        const part = getSelectedSkill()?.parts.find((item) => item.id === partId);
        if (!part) return;
        event.target.value = clampInteger(event.target.value, 0, part.maxQuestions);
        updateComputedScores();
    }, true);

    elements.partsConfigList.addEventListener("click", handlePartConfigClick);
    elements.partsConfigList.addEventListener("change", (event) => {
        if (event.target.matches("input[data-part-field]")) {
            updatePartConfig(event.target);
        }
    });

    elements.scoreForm.addEventListener("submit", upsertRecord);
    elements.resetFormBtn.addEventListener("click", () => resetForm(true, { keepExamDate: false }));
    elements.clearSkillBtn.addEventListener("click", clearCurrentSkill);
    elements.scoreTableBody.addEventListener("click", handleTableAction);
    elements.scoreTableBody.addEventListener("input", (event) => {
        const row = event.target.closest("tr[data-roster-row]");
        if (!row || !row.classList.contains("editing")) return;
        if (event.target.matches(".roster-score-input")) autoSaveRosterScoreRow(row);
    });
    elements.scoreTableBody.addEventListener("change", (event) => {
        const row = event.target.closest("tr[data-roster-row]");
        if (!row || !row.classList.contains("editing")) return;
        if (event.target.matches(".roster-absent")) updateRosterMakeupState(row);
        if (event.target.matches(".roster-score-input, .roster-absent, .roster-makeup")) autoSaveRosterScoreRow(row);
    });

    elements.scoreViewModeSelect?.addEventListener("change", (event) => {
        state.scoreViewMode = event.target.value;
        saveState();
        renderTable();
    });
    elements.scoreViewSemesterSelect?.addEventListener("change", (event) => {
        state.scoreViewSemester = event.target.value;
        const tests = getTestsForSemester(getSelectedClassConfig(), state.scoreViewSemester);
        state.scoreSheetTestId = tests[0]?.id || "";
        saveState();
        renderAll({ keepForm: true });
    });
    elements.scoreSheetSelect?.addEventListener("change", (event) => {
        state.scoreSheetTestId = event.target.value;
        state.selectedSemester = normalizeSemester(state.scoreViewSemester, state.selectedSemester);
        state.selectedTestId = event.target.value;
        ensureValidSelection();
        saveState();
        renderAll({ keepForm: true });
    });

    elements.exportExcelBtn.addEventListener("click", handleExportExcel);
    elements.importExcelInput.addEventListener("change", handleImportExcel);
    if (elements.excelDropZone) {
        ["dragenter", "dragover"].forEach((type) => elements.excelDropZone.addEventListener(type, (event) => {
            event.preventDefault();
            elements.excelDropZone.classList.add("drag-over");
        }));
        ["dragleave", "drop"].forEach((type) => elements.excelDropZone.addEventListener(type, (event) => {
            event.preventDefault();
            elements.excelDropZone.classList.remove("drag-over");
        }));
        elements.excelDropZone.addEventListener("drop", handleExcelDrop);
    }

    elements.sortModeSelect.addEventListener("change", (event) => {
        state.sortMode = event.target.value;
        saveState();
        renderTable();
    });

    elements.searchInput.addEventListener("input", (event) => {
        state.searchText = event.target.value;
        renderTable();
    });

    window.addEventListener("beforeunload", () => {
        if (saveTimer) {
            const payload = JSON.stringify({
                data: state.data,
                settings: getCurrentSettingsSnapshot(),
                reason: "beforeunload",
            });
            if (navigator.sendBeacon && state.storageAvailable) {
                navigator.sendBeacon(`${LOCAL_SERVER_BASE}/api/state`, new Blob([payload], { type: "application/json" }));
            }
        }
    });

    elements.scoreForm.addEventListener("keydown", (event) => {
        if (event.key !== "Enter") return;
        if (!event.target.matches("input")) return;
        event.preventDefault();

        const focusables = [
            elements.studentName,
            ...Array.from(elements.partScoreList.querySelectorAll("input[data-score-part-id]")),
            elements.saveBtn,
        ].filter((item) => item && !item.disabled);

        const currentIndex = focusables.indexOf(event.target);
        const next = focusables[currentIndex + 1];

        if (next) {
            next.focus();
            if (typeof next.select === "function") next.select();
        } else {
            elements.scoreForm.requestSubmit();
        }
    });
}

async function init() {
    await loadState();
    updateStorageHint();
    elements.sortModeSelect.value = state.sortMode;
    bindEvents();
    renderAll();
    await restoreDraftIfAvailable();
}

init();
