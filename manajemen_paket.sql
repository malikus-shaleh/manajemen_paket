-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1:3306
-- Generation Time: Apr 25, 2026 at 03:59 PM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `manajemen_paket`
--

-- --------------------------------------------------------

--
-- Table structure for table `admin`
--

CREATE TABLE `admin` (
  `id` int(11) NOT NULL,
  `google_id` varchar(255) DEFAULT NULL,
  `nama_google` varchar(100) DEFAULT NULL,
  `nama` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) DEFAULT NULL,
  `no_hp` varchar(20) DEFAULT NULL,
  `role` enum('superadmin','satpam','pending') DEFAULT 'pending',
  `is_approved` tinyint(1) DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `admin`
--

INSERT INTO `admin` (`id`, `google_id`, `nama_google`, `nama`, `email`, `password`, `no_hp`, `role`, `is_approved`, `created_at`) VALUES
(5, '101907178000902979504', 'Mohammad Bayan Aldina', 'Mohammad Bayan Aldina', 'bayann.yahoo.id@gmail.com', NULL, '085961417964', 'superadmin', 1, '2026-04-22 01:50:54'),
(3463292, NULL, NULL, 'Bambang Pamungkas', 'bambangpamungkas@gmail.com', '$2b$10$EBq11/P5p/38Gk8jxDLE8O5ERNNGbQC46GYJht0HP9P5buw5K92WK', '089462456146', 'satpam', 1, '2026-04-24 15:56:35');

-- --------------------------------------------------------

--
-- Table structure for table `paket`
--

CREATE TABLE `paket` (
  `id` int(11) NOT NULL,
  `nomor_urut` int(11) NOT NULL,
  `tanggal_harian` date NOT NULL,
  `marketplace` varchar(100) DEFAULT NULL,
  `nama_penerima` varchar(100) NOT NULL,
  `no_hp` varchar(20) NOT NULL,
  `no_resi` varchar(100) NOT NULL,
  `foto_masuk` varchar(255) DEFAULT NULL,
  `foto_keluar` varchar(255) DEFAULT NULL,
  `status` enum('belum_diambil','selesai') DEFAULT 'belum_diambil',
  `satpam_penerima` varchar(100) DEFAULT NULL,
  `satpam_penyerah` varchar(100) DEFAULT NULL,
  `tanggal_masuk` datetime DEFAULT current_timestamp(),
  `tanggal_keluar` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `paket`
--

INSERT INTO `paket` (`id`, `nomor_urut`, `tanggal_harian`, `marketplace`, `nama_penerima`, `no_hp`, `no_resi`, `foto_masuk`, `foto_keluar`, `status`, `satpam_penerima`, `satpam_penyerah`, `tanggal_masuk`, `tanggal_keluar`) VALUES
(10, 0, '0000-00-00', 'TikTok', 'JOKOWI', '081122334455', '73249236623177853257', 'foto-1773848191772.jpg', 'foto-1776823041747.jpg', 'selesai', NULL, 'Mohammad Bayan Aldina', '2026-03-18 22:36:31', '2026-04-22 08:57:21'),
(17, 0, '0000-00-00', 'JNE', 'Naufal Fairuzaj', '081229529149', '646912478364523', 'foto-1776824824237.png', 'foto-1776824886429.png', 'selesai', 'Mohammad Bayan Aldina', 'Mohammad Bayan Aldina', '2026-04-22 09:27:04', '2026-04-22 09:28:06'),
(18, 0, '0000-00-00', 'J&T', 'M. Malikus Shaleh', '08988396703', '63423678432785', 'foto-1776824986537.jpg', NULL, 'belum_diambil', 'Mohammad Bayan Aldina', NULL, '2026-04-22 09:29:46', NULL),
(19, 0, '0000-00-00', 'Shopee', 'Mohammad Bayan Aldina', '085961417964', '67585342574387678', 'foto-1776825007378.jpeg', NULL, 'belum_diambil', 'Mohammad Bayan Aldina', NULL, '2026-04-22 09:30:07', NULL),
(20, 0, '0000-00-00', 'Lazada', 'Stephen Wongso', '082288772981', '84365945725786', 'foto-1776825029426.jpg', NULL, 'belum_diambil', 'Mohammad Bayan Aldina', NULL, '2026-04-22 09:30:29', NULL),
(21, 0, '0000-00-00', 'TikTok', 'Rizki Ardiansyah', '0895412030747', '326731253784215437', 'foto-1776825049039.jpg', NULL, 'belum_diambil', 'Mohammad Bayan Aldina', NULL, '2026-04-22 09:30:49', NULL),
(22, 0, '0000-00-00', 'Shopee', 'Ari Lasso', '081200000071', '43712463861238', 'arsip_paket/arsip_43712463861238_1776898494705/foto_masuk.webp', 'arsip_paket/arsip_43712463861238_1776898494705/foto_keluar.webp', 'selesai', 'Mohammad Bayan Aldina', 'Mohammad Bayan Aldina', '2026-04-23 05:54:54', '2026-04-23 05:56:27'),
(23, 0, '0000-00-00', 'Shopee', 'Anang Hermansyah', '081200000055', '54234174381255', 'arsip_paket/arsip_54234174381255_1776898651882/foto_masuk.webp', 'arsip_paket/arsip_54234174381255_1776898651882/foto_keluar.webp', 'selesai', 'Mohammad Bayan Aldina', 'Mohammad Bayan Aldina', '2026-04-23 05:57:31', '2026-04-23 05:57:45'),
(24, 0, '0000-00-00', 'JNE', 'Mohammad Bayan Aldina', '085961417964', '6123511767768', 'arsip_paket/arsip_6123511767768_1776900573370/foto_masuk.webp', 'arsip_paket/arsip_6123511767768_1776900573370/foto_keluar.webp', 'selesai', 'Mohammad Bayan Aldina', 'Mohammad Bayan Aldina', '2026-04-23 06:29:33', '2026-04-23 06:30:23'),
(25, 0, '0000-00-00', 'JNE', 'Mohammad Bayan Aldina', '085961417964', '172643261341766', 'arsip_paket/arsip_172643261341766_1776901378806/foto_masuk.webp', 'arsip_paket/arsip_172643261341766_1776901378806/foto_keluar.webp', 'selesai', 'Mohammad Bayan Aldina', 'Mohammad Bayan Aldina', '2026-04-23 06:42:59', '2026-04-23 06:43:58'),
(26, 0, '0000-00-00', 'Shopee', 'M. Malikus Shaleh', '08988396703', '62137643617', 'arsip_paket/arsip_62137643617_1776901561743/foto_masuk.webp', NULL, 'belum_diambil', 'Mohammad Bayan Aldina', NULL, '2026-04-23 06:46:01', NULL),
(27, 0, '0000-00-00', 'Shopee', 'Naufal Fairuzaj', '081229529149', '6326548282537', 'arsip_paket/arsip_6326548282537_1776901657391/foto_masuk.webp', 'arsip_paket/arsip_6326548282537_1776901657391/foto_keluar.webp', 'selesai', 'Mohammad Bayan Aldina', 'Bambang Pamungkas', '2026-04-23 06:47:37', '2026-04-24 21:22:21'),
(28, 0, '0000-00-00', 'Shopee', 'Mohammad Bayan Aldina', '085961417964', '1162537298967', 'arsip_paket/mohammad_bayan_aldina/arsip_1162537298967_1776937178630/foto_masuk.webp', 'arsip_paket/mohammad_bayan_aldina/arsip_1162537298967_1776937178630/foto_keluar.webp', 'selesai', 'Mohammad Bayan Aldina', 'Mohammad Bayan Aldina', '2026-04-23 16:39:41', '2026-04-23 21:26:05'),
(29, 0, '0000-00-00', 'Shopee', 'Mohammad Bayan Aldina', '085961417964', '1113234546778', 'arsip_paket/mohammad_bayan_aldina/arsip_1113234546778_1776937406083/foto_masuk.webp', 'arsip_paket/mohammad_bayan_aldina/arsip_1113234546778_1776937406083/foto_keluar.webp', 'selesai', 'Mohammad Bayan Aldina', 'Mohammad Bayan Aldina', '2026-04-23 16:43:26', '2026-04-23 19:43:07'),
(30, 0, '0000-00-00', 'Shopee', 'Mohammad Bayan Aldina', '085961417964', '3126788023111', 'arsip_paket/mohammad_bayan_aldina/arsip_3126788023111_1776937698687/foto_masuk.webp', 'arsip_paket/mohammad_bayan_aldina/arsip_3126788023111_1776937698687/foto_keluar.webp', 'selesai', 'Mohammad Bayan Aldina', 'Mohammad Bayan Aldina', '2026-04-23 16:48:19', '2026-04-23 19:40:27'),
(31, 0, '0000-00-00', 'Shopee', 'Mohammad Bayan Aldina', '085961417964', '12216273125732', 'arsip_paket/mohammad_bayan_aldina/arsip_12216273125732_1776939021543/foto_masuk.webp', 'arsip_paket/mohammad_bayan_aldina/arsip_12216273125732_1776939021543/foto_keluar.webp', 'selesai', 'Mohammad Bayan Aldina', 'Mohammad Bayan Aldina', '2026-04-23 17:10:22', '2026-04-23 19:33:39'),
(32, 0, '0000-00-00', 'Shopee', 'Mohammad Bayan Aldina', '085961417964', '1123525378237', 'arsip_paket/mohammad_bayan_aldina/arsip_1123525378237_1776939879762/foto_masuk.webp', 'arsip_paket/mohammad_bayan_aldina/arsip_1123525378237_1776939879762/foto_keluar.webp', 'selesai', 'Mohammad Bayan Aldina', 'Mohammad Bayan Aldina', '2026-04-23 17:24:40', '2026-04-23 19:32:38'),
(33, 0, '0000-00-00', 'JNE', 'Mohammad Bayan Aldina', '085961417964', '646FFD912478364523', 'arsip_paket/mohammad_bayan_aldina/arsip_646FFD912478364523_1776940243177/foto_masuk.webp', 'arsip_paket/mohammad_bayan_aldina/arsip_646FFD912478364523_1776940243177/foto_keluar.webp', 'selesai', 'Mohammad Bayan Aldina', 'Mohammad Bayan Aldina', '2026-04-23 17:30:43', '2026-04-23 17:36:07'),
(34, 0, '0000-00-00', 'Shopee', 'Mohammad Bayan Aldina', '085961417964', '64691322478364523', 'arsip_paket/mohammad_bayan_aldina/arsip_64691322478364523_1776940603509/foto_masuk.webp', 'arsip_paket/mohammad_bayan_aldina/arsip_64691322478364523_1776940603509/foto_keluar.webp', 'selesai', 'Mohammad Bayan Aldina', 'Mohammad Bayan Aldina', '2026-04-23 17:36:43', '2026-04-23 17:44:02'),
(35, 0, '0000-00-00', 'Shopee', 'Mohammad Bayan Aldina', '085961417964', '2613347176437162', 'arsip_paket/mohammad_bayan_aldina/arsip_2613347176437162_1776948231388/foto_masuk.webp', 'arsip_paket/mohammad_bayan_aldina/arsip_2613347176437162_1776948231388/foto_keluar.webp', 'selesai', 'Mohammad Bayan Aldina', 'Mohammad Bayan Aldina', '2026-04-23 19:43:52', '2026-04-23 19:46:04'),
(36, 0, '0000-00-00', 'Shopee', 'Mohammad Bayan Aldina', '085961417964', '1232123123132131', 'arsip_paket/mohammad_bayan_aldina/arsip_1232123123132131_1776949346996/foto_masuk.webp', 'arsip_paket/mohammad_bayan_aldina/arsip_1232123123132131_1776949346996/foto_keluar.webp', 'selesai', 'Mohammad Bayan Aldina', 'Mohammad Bayan Aldina', '2026-04-23 20:02:27', '2026-04-23 20:02:37'),
(37, 0, '0000-00-00', 'Shopee', 'bambang', '085961417964', '123132132132', 'arsip_paket/mohammad_bayan_aldina/arsip_123132132132_1776954770228/foto_masuk.webp', 'arsip_paket/mohammad_bayan_aldina/arsip_123132132132_1776954770228/foto_keluar.webp', 'selesai', 'Mohammad Bayan Aldina', 'Mohammad Bayan Aldina', '2026-04-23 21:32:50', '2026-04-23 21:34:19'),
(38, 0, '0000-00-00', 'Shopee', 'Mohammad Bayan Aldina', '085961417964', '123123345345', 'arsip_paket/mohammad_bayan_aldina/arsip_123123345345_1777117507520/foto_masuk.webp', 'arsip_paket/mohammad_bayan_aldina/arsip_123123345345_1777117507520/foto_keluar.webp', 'selesai', 'Mohammad Bayan Aldina', 'Mohammad Bayan Aldina', '2026-04-25 18:45:08', '2026-04-25 18:46:01'),
(39, 0, '0000-00-00', 'Shopee', 'Mohammad Bayan Aldina', '085961417964', '121212343545', 'arsip_paket/mohammad_bayan_aldina/arsip_121212343545_1777118084801/foto_masuk.webp', 'arsip_paket/mohammad_bayan_aldina/arsip_121212343545_1777118084801/foto_keluar.webp', 'selesai', 'Mohammad Bayan Aldina', 'Mohammad Bayan Aldina', '2026-04-25 18:54:45', '2026-04-25 18:55:22'),
(40, 0, '0000-00-00', 'JNE', 'Mohammad Bayan Aldina', '085961417964', '123234345456', 'arsip_paket/mohammad_bayan_aldina/arsip_123234345456_1777121056010/foto_masuk.webp', 'arsip_paket/mohammad_bayan_aldina/arsip_123234345456_1777121056010/foto_keluar.webp', 'selesai', 'Mohammad Bayan Aldina', 'Mohammad Bayan Aldina', '2026-04-25 19:44:17', '2026-04-25 19:44:44'),
(41, 0, '0000-00-00', 'JNE', 'Mohammad Bayan Aldina', '085961417964', '14673621734265', 'arsip_paket/mohammad_bayan_aldina/arsip_14673621734265_1777121158105/foto_masuk.webp', 'arsip_paket/mohammad_bayan_aldina/arsip_14673621734265_1777121158105/foto_keluar.webp', 'selesai', 'Mohammad Bayan Aldina', 'Mohammad Bayan Aldina', '2026-04-25 19:45:58', '2026-04-25 19:46:14');

-- --------------------------------------------------------

--
-- Table structure for table `penghuni`
--

CREATE TABLE `penghuni` (
  `nip` varchar(20) NOT NULL,
  `nama` varchar(100) NOT NULL,
  `no_hp` varchar(20) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `penghuni`
--

INSERT INTO `penghuni` (`nip`, `nama`, `no_hp`) VALUES
('197501122001121001', 'Fauzan Habib Assidiq', '0895632367436'),
('197511052000041071', 'Ari Lasso', '081200000071'),
('197511112000011095', 'Daniel Mananta', '081200000095'),
('197511212002121023', 'Hendra Gunawan', '081200000023'),
('197511292000121047', 'Andre Taulany', '081200000047'),
('197607092001011055', 'Anang Hermansyah', '081200000055'),
('197607232001121031', 'Teguh Prakoso', '081200000031'),
('197607282001041079', 'Tulus', '081200000079'),
('197611142000121011', 'Hadi Sucipto', '081200000011'),
('197703112002011063', 'Afgan', '081200000063'),
('197703152004121015', 'Aris Munandar', '081200000015'),
('197703222002041087', 'Enzy Storia', '081200000087'),
('197703312002121039', 'Sigit Purnomo', '081200000039'),
('197803062004011075', 'Anji', '081200000075'),
('197803272004121027', 'Andi Firmansyah', '081200000027'),
('197804252002122004', 'Mohammad Bayan Aldina', '085961417964'),
('197807032004121091', 'Ruben Onsu', '081200000091'),
('197807172004011043', 'Gilang Dirga', '081200000043'),
('197811182004041059', 'Deddy Corbuzier', '081200000059'),
('197903172003121099', 'Gading Marten', '081200000099'),
('197903242003011051', 'Baim Wong', '081200000051'),
('197907072003121019', 'Rudi Haryanto', '081200000019'),
('197907142003041067', 'Armand Maulana', '081200000067'),
('197907212003121007', 'Wahyu Pratama', '081200000007'),
('197911082003121035', 'Suryo Utomo', '081200000035'),
('197911222003011083', 'Sandhy Sondoro', '081200000083'),
('198001022005011025', 'Joko Widodo', '081200000025'),
('198001182005011073', 'Ahmad Dhani', '081200000073'),
('198002152005012002', 'M. Malikus Shaleh', '08988396703'),
('198005112005121041', 'Farhan', '081200000041'),
('198005272005041089', 'Ayu Ting Ting', '081200000089'),
('198009152005041057', 'Aurel Hermansyah', '081200000057'),
('198101072006121049', 'Sule', '081200000049'),
('198101252006041097', 'Andhika Pratama', '081200000097'),
('198105192006041017', 'Muhammad Rizal', '081200000017'),
('198105252006121065', 'Judika', '081200000065'),
('198108112005012008', 'Tri Wulandari', '081200000008'),
('198109012006011081', 'Mutia Ayu', '081200000081'),
('198109042006011033', 'Dedi Mulyadi', '081200000033'),
('198201222007011013', 'Bambang Susilo', '081200000013'),
('198201292007041061', 'Vidi Aldiano', '081200000061'),
('198203102008041003', 'Naufal Fairuzaj', '081229529149'),
('198205092007011029', 'Iwan Fals', '081200000029'),
('198205122007121077', 'Kunto Aji', '081200000077'),
('198209092007041093', 'Boy William', '081200000093'),
('198209262007121045', 'Reza Rahadian', '081200000045'),
('198301142008121037', 'Deny Saputra', '081200000037'),
('198301302008041085', 'Desta', '081200000085'),
('198305032008011053', 'Raffi Ahmad', '081200000053'),
('198306182006042006', 'Stephen Wongso', '082288772981'),
('198309122008041021', 'Arief Rahman', '081200000021'),
('198309202008121069', 'Melly Goeslaw', '081200000069'),
('198406022009012066', 'Duma Riris', '081200000066'),
('198406082009012042', 'Maudy Ayunda', '081200000042'),
('198406122009122090', 'Ivan Gunawan', '081200000090'),
('198406162009042030', 'Sari Indah', '081200000030'),
('198406212009042078', 'Yura Yunita', '081200000078'),
('198406252009122018', 'Anita Kusuma', '081200000018'),
('198406282009122054', 'Nagita Slavina', '081200000054'),
('198410302009042010', 'Rina Melati', '081200000010'),
('198502022010012038', 'Kiki Amalia', '081200000038'),
('198502062010042062', 'Sheila Dara', '081200000062'),
('198502082010042098', 'Ussy Sulistiawaty', '081200000098'),
('198502102010012086', 'Hesti Purwadinata', '081200000086'),
('198502142010042026', 'Dewi Lestari', '081200000026'),
('198502192010122050', 'Nunung', '081200000050'),
('198502242010122074', 'Mulan Jameela', '081200000074'),
('198502282010122014', 'Ika Puspita', '081200000014'),
('198505052010011005', 'Rizki Ardiansyah', '0895412030747'),
('198609092011011009', 'Eko Saputro', '081200000009'),
('198610022011012058', 'Atta Halilintar', '081200000058'),
('198610052011122022', 'Wati Susanti', '081200000022'),
('198610102011122046', 'Isyana Sarasvati', '081200000046'),
('198610152011122082', 'Tompi', '081200000082'),
('198610192011042034', 'Rini Yulianti', '081200000034'),
('198610212011012094', 'Karen Vendela', '081200000094'),
('198610272011042070', 'Anto Hoed', '081200000070'),
('198708052013042044', 'Raisa Andriana', '081200000044'),
('198708082013012068', 'Dewi Gita', '081200000068'),
('198708142012042080', 'Glenn Fredly', '081200000080'),
('198708172012012020', 'Fitriani', '081200000020'),
('198708212012122056', 'Ashanty', '081200000056'),
('198708252013122092', 'Sarwendah', '081200000092'),
('198708302012122032', 'Nia Ramadhani', '081200000032'),
('198812012014122048', 'Ariel Tatum', '081200000048'),
('198812072013042084', 'Vincent Rompies', '081200000084'),
('198812112013012024', 'Lina Marlina', '081200000024'),
('198812142013122060', 'Sabrina Chairunnisa', '081200000060'),
('198812182014012096', 'Viola Maria', '081200000096'),
('198812202014012012', 'Nurul Hidayah', '081200000012'),
('198812252015012036', 'Yulia Citra', '081200000036'),
('198812292014042072', 'Maia Estianty', '081200000072'),
('198904012015012100', 'Gisella Anastasia', '081200000100'),
('198904042015042016', 'Dian Sastrawati', '081200000016'),
('198904082016122088', 'Andre Taulany', '081200000088'),
('198904122015122052', 'Paula Verhoeven', '081200000052'),
('198904162015042076', 'Wina Natalia', '081200000076'),
('198904182014042028', 'Maya Sari', '081200000028'),
('198904222016042040', 'Tara Basro', '081200000040'),
('198904302016012064', 'Rossa', '081200000064');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `admin`
--
ALTER TABLE `admin`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `google_id` (`google_id`);

--
-- Indexes for table `paket`
--
ALTER TABLE `paket`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `penghuni`
--
ALTER TABLE `penghuni`
  ADD PRIMARY KEY (`nip`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `paket`
--
ALTER TABLE `paket`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=42;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
