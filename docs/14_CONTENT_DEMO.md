# 14 — Original demo content & fixture design

Use synthetic educational content and fictional accounts. This fixture is authored for the demo; it is not a real student record or result of a live model call. Teacher review screen may show it as reviewed by demo teacher after explicit seeded setup. A live generation can use the same source but outputs may differ.

## Source: Networking Basics — Cyber City

Copy the following into a text document or supported PDF for demo. Keep source paragraphs/segment IDs for provenance.

- S1: An IP address identifies a network interface for communication over IP networks. IPv4 uses 32 bits, often written as four decimal octets. An IP address and subnet mask help a device determine whether a destination is on its local network.
- S2: DNS (Domain Name System) resolves names to records such as IP addresses. A user can type a domain name instead of remembering its IP address. DNS does not automatically allocate client IP addresses.
- S3: DHCP (Dynamic Host Configuration Protocol) automatically provides network configuration to clients, such as IP address, subnet mask, default gateway and DNS server. A DHCP lease may expire and be renewed.
- S4: A default gateway is the next hop used when a destination is outside the local network and no more specific route exists. A router forwards packets between networks using routing information.

## World structure

| Topic | Lesson | Practice | Reserve recovery |
|---|---|---|---|
| IP Station | S1, address vs subnet | MCQ / T-F | fresh IP scenario |
| DNS Tower | S2, name resolution | MCQ / matching | browser name resolution scenario |
| DHCP Dock | S3, automatic configuration | MCQ / T-F | new laptop configuration scenario |
| Gateway Gate | S4, local vs remote | MCQ / matching | remote destination next-hop scenario |
| Cyber Challenge | mixed | 6–8 distinct vetted items | no identical practice keys reused |

Order IP → DNS → DHCP → Gateway is a suggested path, not an absolute prerequisite. All topics have source refs. Each practice should contain a small set if budget allows; use different content hashes for reserves. Use honest UI copy: “Early evidence” for 1–2 responses, not mastery percentage alone.

## Example items (reviewed by author for illustrative correctness; agent must test)

| Topic | Kind / question | Correct | Feedback |
|---|---|---|---|
| IP | MCQ: Berapa bit alamat IPv4? 16 / 32 / 64 / 128 | 32 | IPv4 menggunakan 32 bit. |
| DNS | MCQ: Layanan apa yang membantu menerjemahkan nama domain menjadi alamat IP? DNS / DHCP / gateway / HTML | DNS | DNS menyediakan record nama, termasuk alamat IP. |
| DHCP | T/F: DHCP dapat memberikan konfigurasi IP secara otomatis. | True | DHCP dapat memberi IP, subnet mask, gateway, dan DNS server. |
| Gateway | T/F: Default gateway digunakan untuk mengirim paket ke tujuan di luar jaringan lokal jika tidak ada rute yang lebih spesifik. | True | Gateway adalah next hop dalam kondisi ini. |
| Mixed | Matching: DNS, DHCP, router → resolusi nama, konfigurasi otomatis, meneruskan paket antarnetwork | exact pairs | Masing-masing memiliki tanggung jawab berbeda. |
| DNS reserve | MCQ: Laptop bisa mengakses server lewat IP, tetapi gagal lewat nama domain. Layanan mana yang relevan diperiksa terlebih dahulu? DNS / printer / DHCP lease saja / monitor | DNS | Gejala ini dapat menunjukkan masalah resolusi nama; bukan diagnosis pasti. |
| DHCP reserve | MCQ: Laptop baru memerlukan IP dan gateway otomatis. Layanan mana yang sesuai? DHCP / DNS / FTP / HTTP | DHCP | DHCP menyediakan konfigurasi jaringan secara otomatis. |

Do not repeat identical items between challenge and practice. Generate or author distinct challenge questions from source. Ensure answer order not biased; use existing verification mechanisms. Use no harmful network commands or real targets.

## Demo accounts/data

- Teacher Rina (synthetic), class “XII TKJ — Demo”. Learner Nara, learner Bima, outsider test account. No real emails or passwords in repo; seed via local env. Demo class code generated at runtime, never fixed production code.
- Nara starts DNS topic. To demonstrate adaptation threshold, seed two prior *distinct* scored DNS items (one correct, one incorrect); third incorrect yields 1/3 = 33.3%, review recommended. Explain these are pre-seeded observations. Then fresh reserve answer updates to 2/4 = 50%, still review recommended; honest UI should not claim immediate mastery. Can instead demonstrate optional recovery after first error without seed.
- Bima enrolled but not started; class denominator 2, started 1, completed 0 until actual demo completion. No attempt = not assessed, not zero score. Teacher cannot see Nara's private independent journey.

## Original art / audio

Create static SVG hero illustration and mascot states, Cyber City world background, icons and completion effect. Keep provenance/author notes and licenses for all third-party assets. Sound optional and off by default; use original or licensed short effects. No copyrighted Duolingo assets or copied character. No real screenshots until implementation; label mockups separately.
