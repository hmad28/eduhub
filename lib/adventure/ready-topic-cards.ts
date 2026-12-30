// Dipakai juga di browser, jadi hanya berisi kartunya. Soal dan kuncinya tetap di server.
import { msg } from "@/lib/i18n/translate";

export interface ReadyTopicCard {
  id: string;
  title: string;
  subject: string;
  icon: string;
  grades: [number, number];
}

export const READY_TOPIC_CARDS: ReadyTopicCard[] = [
  { id: "ekosistem", title: "Ekosistem dan Rantai Makanan", subject: msg("IPA"), icon: "ipa", grades: [5, 10] },
  { id: "pecahan", title: "Pecahan dalam Sehari-hari", subject: msg("Matematika"), icon: "matematika", grades: [4, 7] },
];
