import { t } from "../../i18n";

export interface VersionRecord {
	id: number;
	version: string;
	date: string;
	description: string;
	/** Frase destacada que abre las notas de desarrollo */
	quote?: string;
	notes: string[];
	changes: string[];
}

export const CHANGELOG_DATA: VersionRecord[] = [
	{
		id: 8,
		version: "2.0.0",
		date: "29-12-2026",
		get description() { return t("about:versions.2_0_0_description"); },
		notes: [],
		get changes() {
			return [
				t("about:versions.2_0_0_changes_1"),
				t("about:versions.2_0_0_changes_2"),
				t("about:versions.2_0_0_changes_3"),
				t("about:versions.2_0_0_changes_4"),
				t("about:versions.2_0_0_changes_5"),
				t("about:versions.2_0_0_changes_6"),
				t("about:versions.2_0_0_changes_7"),
				t("about:versions.2_0_0_changes_8"),
				t("about:versions.2_0_0_changes_9"),
				t("about:versions.2_0_0_changes_10"),
				t("about:versions.2_0_0_changes_11"),
				t("about:versions.2_0_0_changes_12"),
				t("about:versions.2_0_0_changes_13"),
				t("about:versions.2_0_0_changes_14"),
				t("about:versions.2_0_0_changes_15"),
			];
		},
	},
	{
		id: 7,
		version: "1.0.1",
		date: "18-12-2026",
		get description() { return t("about:versions.1_0_1_description"); },
		notes: [],
		get changes() {
			return [
				t("about:versions.1_0_1_changes_1"),
				t("about:versions.1_0_1_changes_2"),
				t("about:versions.1_0_1_changes_3"),
				t("about:versions.1_0_1_changes_4"),
				t("about:versions.1_0_1_changes_5"),
			];
		},
	},
	{
		id: 6,
		version: "1.0.0",
		date: "10-06-2026",
		get description() { return t("about:versions.1_0_0_description"); },
		get quote() { return t("about:versions.1_0_0_quote"); },
		get notes() {
			return [
				t("about:versions.1_0_0_notes_1"),
				t("about:versions.1_0_0_notes_2"),
				t("about:versions.1_0_0_notes_3"),
			];
		},
		get changes() {
			return [
				t("about:versions.1_0_0_changes_1"),
				t("about:versions.1_0_0_changes_2"),
				t("about:versions.1_0_0_changes_3"),
				t("about:versions.1_0_0_changes_4"),
				t("about:versions.1_0_0_changes_5"),
				t("about:versions.1_0_0_changes_6"),
				t("about:versions.1_0_0_changes_7"),
				t("about:versions.1_0_0_changes_8"),
				t("about:versions.1_0_0_changes_9"),
				t("about:versions.1_0_0_changes_10"),
				t("about:versions.1_0_0_changes_11"),
				t("about:versions.1_0_0_changes_12"),
				t("about:versions.1_0_0_changes_13"),
				t("about:versions.1_0_0_changes_14"),
				t("about:versions.1_0_0_changes_15"),
				t("about:versions.1_0_0_changes_16"),
				t("about:versions.1_0_0_changes_17"),
				t("about:versions.1_0_0_changes_18"),
				t("about:versions.1_0_0_changes_19"),
			];
		},
	},
	{
		id: 5,
		version: "0.5.0",
		date: "17-05-2026",
		get description() { return t("about:versions.0_5_0_description"); },
		get quote() { return t("about:versions.0_5_0_quote"); },
		get notes() {
			return [
				t("about:versions.0_5_0_notes_1"),
				t("about:versions.0_5_0_notes_2"),
				t("about:versions.0_5_0_notes_3"),
				t("about:versions.0_5_0_notes_4"),
			];
		},
		get changes() {
			return [
				t("about:versions.0_5_0_changes_1"),
				t("about:versions.0_5_0_changes_2"),
				t("about:versions.0_5_0_changes_3"),
				t("about:versions.0_5_0_changes_4"),
				t("about:versions.0_5_0_changes_5"),
				t("about:versions.0_5_0_changes_6"),
				t("about:versions.0_5_0_changes_7"),
				t("about:versions.0_5_0_changes_8"),
				t("about:versions.0_5_0_changes_9"),
			];
		},
	},
	{
		id: 4,
		version: "0.4.0",
		date: "10-05-2026",
		get description() { return t("about:versions.0_4_0_description"); },
		get quote() { return t("about:versions.0_4_0_quote"); },
		get notes() {
			return [
				t("about:versions.0_4_0_notes_1"),
				t("about:versions.0_4_0_notes_2"),
				t("about:versions.0_4_0_notes_3"),
			];
		},
		get changes() {
			return [
				t("about:versions.0_4_0_changes_1"),
				t("about:versions.0_4_0_changes_2"),
				t("about:versions.0_4_0_changes_3"),
				t("about:versions.0_4_0_changes_4"),
				t("about:versions.0_4_0_changes_5"),
				t("about:versions.0_4_0_changes_6"),
				t("about:versions.0_4_0_changes_7"),
				t("about:versions.0_4_0_changes_8"),
				t("about:versions.0_4_0_changes_9"),
				t("about:versions.0_4_0_changes_10"),
				t("about:versions.0_4_0_changes_11"),
				t("about:versions.0_4_0_changes_12"),
			];
		},
	},
	{
		id: 3,
		version: "0.3.0",
		date: "04-05-2026",
		get description() { return t("about:versions.0_3_0_description"); },
		get quote() { return t("about:versions.0_3_0_quote"); },
		get notes() {
			return [
				t("about:versions.0_3_0_notes_1"),
				t("about:versions.0_3_0_notes_2"),
				t("about:versions.0_3_0_notes_3"),
				t("about:versions.0_3_0_notes_4"),
				t("about:versions.0_3_0_notes_5"),
			];
		},
		get changes() {
			return [
				t("about:versions.0_3_0_changes_1"),
				t("about:versions.0_3_0_changes_2"),
				t("about:versions.0_3_0_changes_3"),
				t("about:versions.0_3_0_changes_4"),
				t("about:versions.0_3_0_changes_5"),
				t("about:versions.0_3_0_changes_6"),
				t("about:versions.0_3_0_changes_7"),
				t("about:versions.0_3_0_changes_8"),
				t("about:versions.0_3_0_changes_9"),
			];
		},
	},
	{
		id: 2,
		version: "0.2.0",
		date: "29-04-2026",
		get description() { return t("about:versions.0_2_0_description"); },
		get quote() { return t("about:versions.0_2_0_quote"); },
		get notes() {
			return [
				t("about:versions.0_2_0_notes_1"),
				t("about:versions.0_2_0_notes_2"),
				t("about:versions.0_2_0_notes_3"),
				t("about:versions.0_2_0_notes_4"),
			];
		},
		get changes() {
			return [
				t("about:versions.0_2_0_changes_1"),
				t("about:versions.0_2_0_changes_2"),
				t("about:versions.0_2_0_changes_3"),
				t("about:versions.0_2_0_changes_4"),
				t("about:versions.0_2_0_changes_5"),
				t("about:versions.0_2_0_changes_6"),
				t("about:versions.0_2_0_changes_7"),
			];
		},
	},
	{
		id: 1,
		version: "0.1.0",
		date: "07-04-2026",
		get description() { return t("about:versions.0_1_0_description"); },
		get quote() { return t("about:versions.0_1_0_quote"); },
		get notes() {
			return [
				t("about:versions.0_1_0_notes_1"),
				t("about:versions.0_1_0_notes_2"),
				t("about:versions.0_1_0_notes_3"),
			];
		},
		get changes() {
			return [
				t("about:versions.0_1_0_changes_1"),
				t("about:versions.0_1_0_changes_2"),
				t("about:versions.0_1_0_changes_3"),
				t("about:versions.0_1_0_changes_4"),
			];
		},
	},
];
