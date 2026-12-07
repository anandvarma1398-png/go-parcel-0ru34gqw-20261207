"""Generate the India location seed SQL for GO PARCEL.

Produces INSERT statements for the `locations` table: states' district
headquarters, major cities/metros and a set of towns/villages, each with a
real PIN code where one is known. Output is written to /tmp/locations.sql and
is fed to apply_migrations(data_sql=...).
"""

# (name, district, state, pin, type)
ROWS = [
    # ── Andhra Pradesh ──────────────────────────────────────────────────────
    ("Visakhapatnam", "Visakhapatnam", "Andhra Pradesh", "530001", "metro"),
    ("Vijayawada", "Krishna", "Andhra Pradesh", "520001", "city"),
    ("Guntur", "Guntur", "Andhra Pradesh", "522001", "city"),
    ("Nellore", "Nellore", "Andhra Pradesh", "524001", "city"),
    ("Kurnool", "Kurnool", "Andhra Pradesh", "518001", "city"),
    ("Rajahmundry", "East Godavari", "Andhra Pradesh", "533101", "city"),
    ("Kakinada", "East Godavari", "Andhra Pradesh", "533001", "city"),
    ("Tirupati", "Tirupati", "Andhra Pradesh", "517501", "city"),
    ("Anantapur", "Anantapur", "Andhra Pradesh", "515001", "city"),
    ("Kadapa", "Kadapa", "Andhra Pradesh", "516001", "city"),
    ("Chittoor", "Chittoor", "Andhra Pradesh", "517001", "town"),
    ("Eluru", "West Godavari", "Andhra Pradesh", "534001", "town"),
    ("Ongole", "Prakasam", "Andhra Pradesh", "523001", "town"),
    ("Machilipatnam", "Krishna", "Andhra Pradesh", "521001", "town"),
    ("Srikakulam", "Srikakulam", "Andhra Pradesh", "532001", "town"),
    ("Vizianagaram", "Vizianagaram", "Andhra Pradesh", "535001", "town"),
    ("Nandyal", "Kurnool", "Andhra Pradesh", "518501", "town"),
    ("Proddatur", "Kadapa", "Andhra Pradesh", "516360", "town"),
    ("Bhimavaram", "West Godavari", "Andhra Pradesh", "534201", "town"),
    ("Guntakal", "Anantapur", "Andhra Pradesh", "515801", "town"),
    ("Dharmavaram", "Anantapur", "Andhra Pradesh", "515671", "town"),
    ("Gudivada", "Krishna", "Andhra Pradesh", "521301", "town"),
    ("Narasaraopet", "Guntur", "Andhra Pradesh", "522601", "town"),
    ("Tadepalligudem", "West Godavari", "Andhra Pradesh", "534101", "town"),
    ("Amaravati", "Guntur", "Andhra Pradesh", "522020", "city"),
    ("Puttaparthi", "Anantapur", "Andhra Pradesh", "515134", "village"),
    ("Araku Valley", "Visakhapatnam", "Andhra Pradesh", "531149", "village"),
    ("Lepakshi", "Anantapur", "Andhra Pradesh", "515331", "village"),

    # ── Arunachal Pradesh ───────────────────────────────────────────────────
    ("Itanagar", "Papum Pare", "Arunachal Pradesh", "791111", "city"),
    ("Naharlagun", "Papum Pare", "Arunachal Pradesh", "791110", "town"),
    ("Pasighat", "East Siang", "Arunachal Pradesh", "791102", "town"),
    ("Tawang", "Tawang", "Arunachal Pradesh", "790104", "town"),
    ("Ziro", "Lower Subansiri", "Arunachal Pradesh", "791120", "town"),
    ("Bomdila", "West Kameng", "Arunachal Pradesh", "790001", "town"),
    ("Tezu", "Lohit", "Arunachal Pradesh", "792001", "town"),
    ("Along", "West Siang", "Arunachal Pradesh", "791001", "town"),

    # ── Assam ───────────────────────────────────────────────────────────────
    ("Guwahati", "Kamrup Metropolitan", "Assam", "781001", "metro"),
    ("Dibrugarh", "Dibrugarh", "Assam", "786001", "city"),
    ("Silchar", "Cachar", "Assam", "788001", "city"),
    ("Jorhat", "Jorhat", "Assam", "785001", "city"),
    ("Tezpur", "Sonitpur", "Assam", "784001", "town"),
    ("Nagaon", "Nagaon", "Assam", "782001", "town"),
    ("Tinsukia", "Tinsukia", "Assam", "786125", "town"),
    ("Bongaigaon", "Bongaigaon", "Assam", "783380", "town"),
    ("Dhubri", "Dhubri", "Assam", "783301", "town"),
    ("Sivasagar", "Sivasagar", "Assam", "785640", "town"),
    ("Goalpara", "Goalpara", "Assam", "783101", "town"),
    ("Barpeta", "Barpeta", "Assam", "781301", "town"),
    ("Karimganj", "Karimganj", "Assam", "788710", "town"),
    ("Diphu", "Karbi Anglong", "Assam", "782460", "town"),
    ("Haflong", "Dima Hasao", "Assam", "788819", "town"),
    ("Majuli", "Majuli", "Assam", "785104", "village"),

    # ── Bihar ───────────────────────────────────────────────────────────────
    ("Patna", "Patna", "Bihar", "800001", "metro"),
    ("Gaya", "Gaya", "Bihar", "823001", "city"),
    ("Bhagalpur", "Bhagalpur", "Bihar", "812001", "city"),
    ("Muzaffarpur", "Muzaffarpur", "Bihar", "842001", "city"),
    ("Darbhanga", "Darbhanga", "Bihar", "846001", "city"),
    ("Purnia", "Purnia", "Bihar", "854301", "city"),
    ("Arrah", "Bhojpur", "Bihar", "802301", "town"),
    ("Begusarai", "Begusarai", "Bihar", "851101", "town"),
    ("Katihar", "Katihar", "Bihar", "854105", "town"),
    ("Munger", "Munger", "Bihar", "811201", "town"),
    ("Chhapra", "Saran", "Bihar", "841301", "town"),
    ("Danapur", "Patna", "Bihar", "801503", "town"),
    ("Saharsa", "Saharsa", "Bihar", "852201", "town"),
    ("Sasaram", "Rohtas", "Bihar", "821115", "town"),
    ("Hajipur", "Vaishali", "Bihar", "844101", "town"),
    ("Motihari", "East Champaran", "Bihar", "845401", "town"),
    ("Bettiah", "West Champaran", "Bihar", "845438", "town"),
    ("Siwan", "Siwan", "Bihar", "841226", "town"),
    ("Nalanda", "Nalanda", "Bihar", "803111", "town"),
    ("Bodh Gaya", "Gaya", "Bihar", "824231", "village"),
    ("Rajgir", "Nalanda", "Bihar", "803116", "village"),

    # ── Chhattisgarh ────────────────────────────────────────────────────────
    ("Raipur", "Raipur", "Chhattisgarh", "492001", "metro"),
    ("Bhilai", "Durg", "Chhattisgarh", "490001", "city"),
    ("Bilaspur", "Bilaspur", "Chhattisgarh", "495001", "city"),
    ("Korba", "Korba", "Chhattisgarh", "495677", "town"),
    ("Durg", "Durg", "Chhattisgarh", "491001", "city"),
    ("Rajnandgaon", "Rajnandgaon", "Chhattisgarh", "491441", "town"),
    ("Jagdalpur", "Bastar", "Chhattisgarh", "494001", "town"),
    ("Ambikapur", "Surguja", "Chhattisgarh", "497001", "town"),
    ("Raigarh", "Raigarh", "Chhattisgarh", "496001", "town"),
    ("Dhamtari", "Dhamtari", "Chhattisgarh", "493773", "town"),

    # ── Goa ─────────────────────────────────────────────────────────────────
    ("Panaji", "North Goa", "Goa", "403001", "city"),
    ("Margao", "South Goa", "Goa", "403601", "city"),
    ("Vasco da Gama", "South Goa", "Goa", "403802", "city"),
    ("Mapusa", "North Goa", "Goa", "403507", "town"),
    ("Ponda", "North Goa", "Goa", "403401", "town"),
    ("Calangute", "North Goa", "Goa", "403516", "town"),
    ("Canacona", "South Goa", "Goa", "403702", "town"),

    # ── Gujarat ─────────────────────────────────────────────────────────────
    ("Ahmedabad", "Ahmedabad", "Gujarat", "380001", "metro"),
    ("Surat", "Surat", "Gujarat", "395001", "metro"),
    ("Vadodara", "Vadodara", "Gujarat", "390001", "city"),
    ("Rajkot", "Rajkot", "Gujarat", "360001", "city"),
    ("Bhavnagar", "Bhavnagar", "Gujarat", "364001", "city"),
    ("Jamnagar", "Jamnagar", "Gujarat", "361001", "city"),
    ("Junagadh", "Junagadh", "Gujarat", "362001", "city"),
    ("Gandhinagar", "Gandhinagar", "Gujarat", "382010", "city"),
    ("Anand", "Anand", "Gujarat", "388001", "town"),
    ("Navsari", "Navsari", "Gujarat", "396445", "town"),
    ("Bharuch", "Bharuch", "Gujarat", "392001", "town"),
    ("Mehsana", "Mehsana", "Gujarat", "384001", "town"),
    ("Palanpur", "Banaskantha", "Gujarat", "385001", "town"),
    ("Bhuj", "Kutch", "Gujarat", "370001", "town"),
    ("Porbandar", "Porbandar", "Gujarat", "360575", "town"),
    ("Veraval", "Gir Somnath", "Gujarat", "362265", "town"),
    ("Godhra", "Panchmahal", "Gujarat", "389001", "town"),
    ("Valsad", "Valsad", "Gujarat", "396001", "town"),
    ("Morbi", "Morbi", "Gujarat", "363641", "town"),
    ("Dwarka", "Devbhumi Dwarka", "Gujarat", "361335", "village"),
    ("Somnath", "Gir Somnath", "Gujarat", "362268", "village"),

    # ── Haryana ─────────────────────────────────────────────────────────────
    ("Gurugram", "Gurugram", "Haryana", "122001", "metro"),
    ("Faridabad", "Faridabad", "Haryana", "121001", "metro"),
    ("Panipat", "Panipat", "Haryana", "132103", "city"),
    ("Ambala", "Ambala", "Haryana", "134003", "city"),
    ("Yamunanagar", "Yamunanagar", "Haryana", "135001", "city"),
    ("Rohtak", "Rohtak", "Haryana", "124001", "city"),
    ("Hisar", "Hisar", "Haryana", "125001", "city"),
    ("Karnal", "Karnal", "Haryana", "132001", "city"),
    ("Sonipat", "Sonipat", "Haryana", "131001", "city"),
    ("Panchkula", "Panchkula", "Haryana", "134109", "city"),
    ("Bhiwani", "Bhiwani", "Haryana", "127021", "town"),
    ("Sirsa", "Sirsa", "Haryana", "125055", "town"),
    ("Jind", "Jind", "Haryana", "126102", "town"),
    ("Kaithal", "Kaithal", "Haryana", "136027", "town"),
    ("Rewari", "Rewari", "Haryana", "123401", "town"),
    ("Palwal", "Palwal", "Haryana", "121102", "town"),
    ("Narnaul", "Mahendragarh", "Haryana", "123001", "town"),
    ("Kurukshetra", "Kurukshetra", "Haryana", "136118", "town"),

    # ── Himachal Pradesh ────────────────────────────────────────────────────
    ("Shimla", "Shimla", "Himachal Pradesh", "171001", "city"),
    ("Manali", "Kullu", "Himachal Pradesh", "175131", "town"),
    ("Dharamshala", "Kangra", "Himachal Pradesh", "176215", "city"),
    ("Solan", "Solan", "Himachal Pradesh", "173212", "town"),
    ("Mandi", "Mandi", "Himachal Pradesh", "175001", "town"),
    ("Kullu", "Kullu", "Himachal Pradesh", "175101", "town"),
    ("Bilaspur", "Bilaspur", "Himachal Pradesh", "174001", "town"),
    ("Hamirpur", "Hamirpur", "Himachal Pradesh", "177001", "town"),
    ("Una", "Una", "Himachal Pradesh", "174303", "town"),
    ("Chamba", "Chamba", "Himachal Pradesh", "176310", "town"),
    ("Kinnaur", "Kinnaur", "Himachal Pradesh", "172101", "town"),
    ("Keylong", "Lahaul and Spiti", "Himachal Pradesh", "175132", "village"),
    ("Spiti", "Lahaul and Spiti", "Himachal Pradesh", "172114", "village"),

    # ── Jharkhand ───────────────────────────────────────────────────────────
    ("Ranchi", "Ranchi", "Jharkhand", "834001", "metro"),
    ("Jamshedpur", "East Singhbhum", "Jharkhand", "831001", "city"),
    ("Dhanbad", "Dhanbad", "Jharkhand", "826001", "city"),
    ("Bokaro Steel City", "Bokaro", "Jharkhand", "827001", "city"),
    ("Deoghar", "Deoghar", "Jharkhand", "814112", "town"),
    ("Hazaribagh", "Hazaribagh", "Jharkhand", "825301", "town"),
    ("Giridih", "Giridih", "Jharkhand", "815301", "town"),
    ("Ramgarh", "Ramgarh", "Jharkhand", "829122", "town"),
    ("Dumka", "Dumka", "Jharkhand", "814101", "town"),
    ("Chaibasa", "West Singhbhum", "Jharkhand", "833201", "town"),
    ("Palamu", "Palamu", "Jharkhand", "822101", "town"),

    # ── Karnataka ───────────────────────────────────────────────────────────
    ("Bengaluru", "Bengaluru Urban", "Karnataka", "560001", "metro"),
    ("Mysuru", "Mysuru", "Karnataka", "570001", "city"),
    ("Hubballi", "Dharwad", "Karnataka", "580020", "city"),
    ("Mangaluru", "Dakshina Kannada", "Karnataka", "575001", "city"),
    ("Belagavi", "Belagavi", "Karnataka", "590001", "city"),
    ("Davangere", "Davangere", "Karnataka", "577001", "city"),
    ("Ballari", "Ballari", "Karnataka", "583101", "city"),
    ("Vijayapura", "Vijayapura", "Karnataka", "586101", "city"),
    ("Shivamogga", "Shivamogga", "Karnataka", "577201", "city"),
    ("Tumakuru", "Tumakuru", "Karnataka", "572101", "city"),
    ("Raichur", "Raichur", "Karnataka", "584101", "town"),
    ("Bidar", "Bidar", "Karnataka", "585401", "town"),
    ("Hassan", "Hassan", "Karnataka", "573201", "town"),
    ("Udupi", "Udupi", "Karnataka", "576101", "town"),
    ("Chikkamagaluru", "Chikkamagaluru", "Karnataka", "577101", "town"),
    ("Kolar", "Kolar", "Karnataka", "563101", "town"),
    ("Mandya", "Mandya", "Karnataka", "571401", "town"),
    ("Chitradurga", "Chitradurga", "Karnataka", "577501", "town"),
    ("Karwar", "Uttara Kannada", "Karnataka", "581301", "town"),
    ("Gadag", "Gadag", "Karnataka", "582101", "town"),
    ("Hampi", "Vijayanagara", "Karnataka", "583239", "village"),
    ("Coorg", "Kodagu", "Karnataka", "571201", "town"),

    # ── Kerala ──────────────────────────────────────────────────────────────
    ("Thiruvananthapuram", "Thiruvananthapuram", "Kerala", "695001", "metro"),
    ("Kochi", "Ernakulam", "Kerala", "682001", "metro"),
    ("Kozhikode", "Kozhikode", "Kerala", "673001", "city"),
    ("Thrissur", "Thrissur", "Kerala", "680001", "city"),
    ("Kollam", "Kollam", "Kerala", "691001", "city"),
    ("Kannur", "Kannur", "Kerala", "670001", "city"),
    ("Alappuzha", "Alappuzha", "Kerala", "688001", "city"),
    ("Palakkad", "Palakkad", "Kerala", "678001", "city"),
    ("Malappuram", "Malappuram", "Kerala", "676505", "town"),
    ("Kottayam", "Kottayam", "Kerala", "686001", "city"),
    ("Pathanamthitta", "Pathanamthitta", "Kerala", "689645", "town"),
    ("Idukki", "Idukki", "Kerala", "685602", "town"),
    ("Wayanad", "Wayanad", "Kerala", "673121", "town"),
    ("Munnar", "Idukki", "Kerala", "685612", "village"),
    ("Kovalam", "Thiruvananthapuram", "Kerala", "695527", "village"),
    ("Guruvayur", "Thrissur", "Kerala", "680101", "village"),

    # ── Madhya Pradesh ──────────────────────────────────────────────────────
    ("Bhopal", "Bhopal", "Madhya Pradesh", "462001", "metro"),
    ("Indore", "Indore", "Madhya Pradesh", "452001", "metro"),
    ("Jabalpur", "Jabalpur", "Madhya Pradesh", "482001", "city"),
    ("Gwalior", "Gwalior", "Madhya Pradesh", "474001", "city"),
    ("Ujjain", "Ujjain", "Madhya Pradesh", "456001", "city"),
    ("Sagar", "Sagar", "Madhya Pradesh", "470001", "city"),
    ("Dewas", "Dewas", "Madhya Pradesh", "455001", "city"),
    ("Satna", "Satna", "Madhya Pradesh", "485001", "town"),
    ("Ratlam", "Ratlam", "Madhya Pradesh", "457001", "town"),
    ("Rewa", "Rewa", "Madhya Pradesh", "486001", "town"),
    ("Murwara", "Katni", "Madhya Pradesh", "483501", "town"),
    ("Singrauli", "Singrauli", "Madhya Pradesh", "486889", "town"),
    ("Burhanpur", "Burhanpur", "Madhya Pradesh", "450331", "town"),
    ("Khandwa", "Khandwa", "Madhya Pradesh", "450001", "town"),
    ("Chhindwara", "Chhindwara", "Madhya Pradesh", "480001", "town"),
    ("Shivpuri", "Shivpuri", "Madhya Pradesh", "473551", "town"),
    ("Vidisha", "Vidisha", "Madhya Pradesh", "464001", "town"),
    ("Chhatarpur", "Chhatarpur", "Madhya Pradesh", "471001", "town"),
    ("Khajuraho", "Chhatarpur", "Madhya Pradesh", "471606", "village"),
    ("Pachmarhi", "Narmadapuram", "Madhya Pradesh", "461881", "village"),

    # ── Maharashtra ─────────────────────────────────────────────────────────
    ("Mumbai", "Mumbai City", "Maharashtra", "400001", "metro"),
    ("Pune", "Pune", "Maharashtra", "411001", "metro"),
    ("Nagpur", "Nagpur", "Maharashtra", "440001", "metro"),
    ("Thane", "Thane", "Maharashtra", "400601", "metro"),
    ("Nashik", "Nashik", "Maharashtra", "422001", "city"),
    ("Aurangabad", "Aurangabad", "Maharashtra", "431001", "city"),
    ("Solapur", "Solapur", "Maharashtra", "413001", "city"),
    ("Kolhapur", "Kolhapur", "Maharashtra", "416001", "city"),
    ("Amravati", "Amravati", "Maharashtra", "444601", "city"),
    ("Nanded", "Nanded", "Maharashtra", "431601", "city"),
    ("Sangli", "Sangli", "Maharashtra", "416416", "city"),
    ("Jalgaon", "Jalgaon", "Maharashtra", "425001", "city"),
    ("Akola", "Akola", "Maharashtra", "444001", "city"),
    ("Latur", "Latur", "Maharashtra", "413512", "city"),
    ("Ahmednagar", "Ahmednagar", "Maharashtra", "414001", "city"),
    ("Chandrapur", "Chandrapur", "Maharashtra", "442401", "town"),
    ("Parbhani", "Parbhani", "Maharashtra", "431401", "town"),
    ("Navi Mumbai", "Thane", "Maharashtra", "400703", "metro"),
    ("Panvel", "Raigad", "Maharashtra", "410206", "city"),
    ("Satara", "Satara", "Maharashtra", "415001", "town"),
    ("Ratnagiri", "Ratnagiri", "Maharashtra", "415612", "town"),
    ("Alibaug", "Raigad", "Maharashtra", "402201", "town"),
    ("Lonavala", "Pune", "Maharashtra", "410401", "town"),
    ("Mahabaleshwar", "Satara", "Maharashtra", "412806", "village"),
    ("Shirdi", "Ahmednagar", "Maharashtra", "423109", "village"),
    ("Ajanta", "Aurangabad", "Maharashtra", "431117", "village"),

    # ── Manipur ─────────────────────────────────────────────────────────────
    ("Imphal", "Imphal West", "Manipur", "795001", "city"),
    ("Thoubal", "Thoubal", "Manipur", "795138", "town"),
    ("Churachandpur", "Churachandpur", "Manipur", "795128", "town"),
    ("Bishnupur", "Bishnupur", "Manipur", "795126", "town"),
    ("Ukhrul", "Ukhrul", "Manipur", "795142", "town"),

    # ── Meghalaya ───────────────────────────────────────────────────────────
    ("Shillong", "East Khasi Hills", "Meghalaya", "793001", "city"),
    ("Tura", "West Garo Hills", "Meghalaya", "794001", "town"),
    ("Cherrapunji", "East Khasi Hills", "Meghalaya", "793108", "village"),
    ("Jowai", "West Jaintia Hills", "Meghalaya", "793150", "town"),
    ("Nongstoin", "West Khasi Hills", "Meghalaya", "793119", "town"),

    # ── Mizoram ─────────────────────────────────────────────────────────────
    ("Aizawl", "Aizawl", "Mizoram", "796001", "city"),
    ("Lunglei", "Lunglei", "Mizoram", "796701", "town"),
    ("Champhai", "Champhai", "Mizoram", "796321", "town"),
    ("Serchhip", "Serchhip", "Mizoram", "796181", "town"),

    # ── Nagaland ────────────────────────────────────────────────────────────
    ("Kohima", "Kohima", "Nagaland", "797001", "city"),
    ("Dimapur", "Dimapur", "Nagaland", "797112", "city"),
    ("Mokokchung", "Mokokchung", "Nagaland", "798601", "town"),
    ("Tuensang", "Tuensang", "Nagaland", "798612", "town"),
    ("Wokha", "Wokha", "Nagaland", "797111", "town"),

    # ── Odisha ──────────────────────────────────────────────────────────────
    ("Bhubaneswar", "Khordha", "Odisha", "751001", "metro"),
    ("Cuttack", "Cuttack", "Odisha", "753001", "city"),
    ("Rourkela", "Sundargarh", "Odisha", "769001", "city"),
    ("Berhampur", "Ganjam", "Odisha", "760001", "city"),
    ("Sambalpur", "Sambalpur", "Odisha", "768001", "city"),
    ("Puri", "Puri", "Odisha", "752001", "city"),
    ("Balasore", "Balasore", "Odisha", "756001", "town"),
    ("Bhadrak", "Bhadrak", "Odisha", "756100", "town"),
    ("Baripada", "Mayurbhanj", "Odisha", "757001", "town"),
    ("Jharsuguda", "Jharsuguda", "Odisha", "768201", "town"),
    ("Angul", "Angul", "Odisha", "759122", "town"),
    ("Koraput", "Koraput", "Odisha", "764020", "town"),
    ("Konark", "Puri", "Odisha", "752111", "village"),

    # ── Punjab ──────────────────────────────────────────────────────────────
    ("Ludhiana", "Ludhiana", "Punjab", "141001", "metro"),
    ("Amritsar", "Amritsar", "Punjab", "143001", "city"),
    ("Jalandhar", "Jalandhar", "Punjab", "144001", "city"),
    ("Patiala", "Patiala", "Punjab", "147001", "city"),
    ("Bathinda", "Bathinda", "Punjab", "151001", "city"),
    ("Mohali", "SAS Nagar", "Punjab", "160055", "city"),
    ("Hoshiarpur", "Hoshiarpur", "Punjab", "146001", "town"),
    ("Batala", "Gurdaspur", "Punjab", "143505", "town"),
    ("Pathankot", "Pathankot", "Punjab", "145001", "town"),
    ("Moga", "Moga", "Punjab", "142001", "town"),
    ("Firozpur", "Firozpur", "Punjab", "152001", "town"),
    ("Sangrur", "Sangrur", "Punjab", "148001", "town"),
    ("Barnala", "Barnala", "Punjab", "148101", "town"),

    # ── Rajasthan ───────────────────────────────────────────────────────────
    ("Jaipur", "Jaipur", "Rajasthan", "302001", "metro"),
    ("Jodhpur", "Jodhpur", "Rajasthan", "342001", "city"),
    ("Udaipur", "Udaipur", "Rajasthan", "313001", "city"),
    ("Kota", "Kota", "Rajasthan", "324001", "city"),
    ("Bikaner", "Bikaner", "Rajasthan", "334001", "city"),
    ("Ajmer", "Ajmer", "Rajasthan", "305001", "city"),
    ("Alwar", "Alwar", "Rajasthan", "301001", "city"),
    ("Bhilwara", "Bhilwara", "Rajasthan", "311001", "city"),
    ("Sikar", "Sikar", "Rajasthan", "332001", "town"),
    ("Pali", "Pali", "Rajasthan", "306401", "town"),
    ("Sri Ganganagar", "Sri Ganganagar", "Rajasthan", "335001", "town"),
    ("Bharatpur", "Bharatpur", "Rajasthan", "321001", "town"),
    ("Churu", "Churu", "Rajasthan", "331001", "town"),
    ("Jhunjhunu", "Jhunjhunu", "Rajasthan", "333001", "town"),
    ("Barmer", "Barmer", "Rajasthan", "344001", "town"),
    ("Jaisalmer", "Jaisalmer", "Rajasthan", "345001", "town"),
    ("Mount Abu", "Sirohi", "Rajasthan", "307501", "village"),
    ("Pushkar", "Ajmer", "Rajasthan", "305022", "village"),

    # ── Sikkim ──────────────────────────────────────────────────────────────
    ("Gangtok", "East Sikkim", "Sikkim", "737101", "city"),
    ("Namchi", "South Sikkim", "Sikkim", "737126", "town"),
    ("Gyalshing", "West Sikkim", "Sikkim", "737111", "town"),
    ("Mangan", "North Sikkim", "Sikkim", "737116", "town"),
    ("Pelling", "West Sikkim", "Sikkim", "737113", "village"),

    # ── Tamil Nadu ──────────────────────────────────────────────────────────
    ("Chennai", "Chennai", "Tamil Nadu", "600001", "metro"),
    ("Coimbatore", "Coimbatore", "Tamil Nadu", "641001", "metro"),
    ("Madurai", "Madurai", "Tamil Nadu", "625001", "city"),
    ("Tiruchirappalli", "Tiruchirappalli", "Tamil Nadu", "620001", "city"),
    ("Salem", "Salem", "Tamil Nadu", "636001", "city"),
    ("Tirunelveli", "Tirunelveli", "Tamil Nadu", "627001", "city"),
    ("Tiruppur", "Tiruppur", "Tamil Nadu", "641601", "city"),
    ("Erode", "Erode", "Tamil Nadu", "638001", "city"),
    ("Vellore", "Vellore", "Tamil Nadu", "632001", "city"),
    ("Thoothukudi", "Thoothukudi", "Tamil Nadu", "628001", "city"),
    ("Dindigul", "Dindigul", "Tamil Nadu", "624001", "town"),
    ("Thanjavur", "Thanjavur", "Tamil Nadu", "613001", "town"),
    ("Nagercoil", "Kanyakumari", "Tamil Nadu", "629001", "town"),
    ("Kanchipuram", "Kanchipuram", "Tamil Nadu", "631501", "town"),
    ("Cuddalore", "Cuddalore", "Tamil Nadu", "607001", "town"),
    ("Karur", "Karur", "Tamil Nadu", "639001", "town"),
    ("Ooty", "Nilgiris", "Tamil Nadu", "643001", "town"),
    ("Kumbakonam", "Thanjavur", "Tamil Nadu", "612001", "town"),
    ("Hosur", "Krishnagiri", "Tamil Nadu", "635109", "town"),
    ("Rameswaram", "Ramanathapuram", "Tamil Nadu", "623526", "village"),
    ("Kanyakumari", "Kanyakumari", "Tamil Nadu", "629702", "village"),
    ("Mahabalipuram", "Chengalpattu", "Tamil Nadu", "603104", "village"),

    # ── Telangana ───────────────────────────────────────────────────────────
    ("Hyderabad", "Hyderabad", "Telangana", "500001", "metro"),
    ("Warangal", "Warangal", "Telangana", "506002", "city"),
    ("Nizamabad", "Nizamabad", "Telangana", "503001", "city"),
    ("Karimnagar", "Karimnagar", "Telangana", "505001", "city"),
    ("Khammam", "Khammam", "Telangana", "507001", "city"),
    ("Ramagundam", "Peddapalli", "Telangana", "505208", "town"),
    ("Mahbubnagar", "Mahbubnagar", "Telangana", "509001", "town"),
    ("Nalgonda", "Nalgonda", "Telangana", "508001", "town"),
    ("Adilabad", "Adilabad", "Telangana", "504001", "town"),
    ("Suryapet", "Suryapet", "Telangana", "508213", "town"),
    ("Siddipet", "Siddipet", "Telangana", "502103", "town"),
    ("Secunderabad", "Hyderabad", "Telangana", "500003", "city"),

    # ── Tripura ─────────────────────────────────────────────────────────────
    ("Agartala", "West Tripura", "Tripura", "799001", "city"),
    ("Udaipur", "Gomati", "Tripura", "799120", "town"),
    ("Dharmanagar", "North Tripura", "Tripura", "799250", "town"),
    ("Kailashahar", "Unakoti", "Tripura", "799277", "town"),

    # ── Uttar Pradesh ───────────────────────────────────────────────────────
    ("Lucknow", "Lucknow", "Uttar Pradesh", "226001", "metro"),
    ("Kanpur", "Kanpur Nagar", "Uttar Pradesh", "208001", "metro"),
    ("Ghaziabad", "Ghaziabad", "Uttar Pradesh", "201001", "metro"),
    ("Agra", "Agra", "Uttar Pradesh", "282001", "city"),
    ("Varanasi", "Varanasi", "Uttar Pradesh", "221001", "city"),
    ("Meerut", "Meerut", "Uttar Pradesh", "250001", "city"),
    ("Prayagraj", "Prayagraj", "Uttar Pradesh", "211001", "city"),
    ("Bareilly", "Bareilly", "Uttar Pradesh", "243001", "city"),
    ("Aligarh", "Aligarh", "Uttar Pradesh", "202001", "city"),
    ("Moradabad", "Moradabad", "Uttar Pradesh", "244001", "city"),
    ("Saharanpur", "Saharanpur", "Uttar Pradesh", "247001", "city"),
    ("Gorakhpur", "Gorakhpur", "Uttar Pradesh", "273001", "city"),
    ("Noida", "Gautam Buddha Nagar", "Uttar Pradesh", "201301", "metro"),
    ("Firozabad", "Firozabad", "Uttar Pradesh", "283203", "city"),
    ("Jhansi", "Jhansi", "Uttar Pradesh", "284001", "city"),
    ("Muzaffarnagar", "Muzaffarnagar", "Uttar Pradesh", "251001", "city"),
    ("Mathura", "Mathura", "Uttar Pradesh", "281001", "city"),
    ("Ayodhya", "Ayodhya", "Uttar Pradesh", "224001", "city"),
    ("Rampur", "Rampur", "Uttar Pradesh", "244901", "town"),
    ("Shahjahanpur", "Shahjahanpur", "Uttar Pradesh", "242001", "town"),
    ("Farrukhabad", "Farrukhabad", "Uttar Pradesh", "209625", "town"),
    ("Mau", "Mau", "Uttar Pradesh", "275101", "town"),
    ("Hapur", "Hapur", "Uttar Pradesh", "245101", "town"),
    ("Etawah", "Etawah", "Uttar Pradesh", "206001", "town"),
    ("Mirzapur", "Mirzapur", "Uttar Pradesh", "231001", "town"),
    ("Budaun", "Budaun", "Uttar Pradesh", "243601", "town"),
    ("Sultanpur", "Sultanpur", "Uttar Pradesh", "228001", "town"),
    ("Vrindavan", "Mathura", "Uttar Pradesh", "281121", "village"),
    ("Sarnath", "Varanasi", "Uttar Pradesh", "221007", "village"),

    # ── Uttarakhand ─────────────────────────────────────────────────────────
    ("Dehradun", "Dehradun", "Uttarakhand", "248001", "city"),
    ("Haridwar", "Haridwar", "Uttarakhand", "249401", "city"),
    ("Rishikesh", "Dehradun", "Uttarakhand", "249201", "city"),
    ("Roorkee", "Haridwar", "Uttarakhand", "247667", "city"),
    ("Haldwani", "Nainital", "Uttarakhand", "263139", "city"),
    ("Nainital", "Nainital", "Uttarakhand", "263001", "town"),
    ("Mussoorie", "Dehradun", "Uttarakhand", "248179", "town"),
    ("Almora", "Almora", "Uttarakhand", "263601", "town"),
    ("Pithoragarh", "Pithoragarh", "Uttarakhand", "262501", "town"),
    ("Rudrapur", "Udham Singh Nagar", "Uttarakhand", "263153", "town"),
    ("Kedarnath", "Rudraprayag", "Uttarakhand", "246445", "village"),
    ("Badrinath", "Chamoli", "Uttarakhand", "246422", "village"),
    ("Gangotri", "Uttarkashi", "Uttarakhand", "249135", "village"),
    ("Joshimath", "Chamoli", "Uttarakhand", "246443", "village"),

    # ── West Bengal ─────────────────────────────────────────────────────────
    ("Kolkata", "Kolkata", "West Bengal", "700001", "metro"),
    ("Howrah", "Howrah", "West Bengal", "711101", "metro"),
    ("Durgapur", "Paschim Bardhaman", "West Bengal", "713201", "city"),
    ("Asansol", "Paschim Bardhaman", "West Bengal", "713301", "city"),
    ("Siliguri", "Darjeeling", "West Bengal", "734001", "city"),
    ("Darjeeling", "Darjeeling", "West Bengal", "734101", "town"),
    ("Kharagpur", "Paschim Medinipur", "West Bengal", "721301", "town"),
    ("Bardhaman", "Purba Bardhaman", "West Bengal", "713101", "town"),
    ("Malda", "Malda", "West Bengal", "732101", "town"),
    ("Baharampur", "Murshidabad", "West Bengal", "742101", "town"),
    ("Habra", "North 24 Parganas", "West Bengal", "743263", "town"),
    ("Krishnanagar", "Nadia", "West Bengal", "741101", "town"),
    ("Jalpaiguri", "Jalpaiguri", "West Bengal", "735101", "town"),
    ("Cooch Behar", "Cooch Behar", "West Bengal", "736101", "town"),
    ("Purulia", "Purulia", "West Bengal", "723101", "town"),
    ("Barasat", "North 24 Parganas", "West Bengal", "700124", "town"),
    ("Kalimpong", "Kalimpong", "West Bengal", "734301", "town"),
    ("Sundarbans", "South 24 Parganas", "West Bengal", "743370", "village"),
    ("Shantiniketan", "Birbhum", "West Bengal", "731235", "village"),

    # ── Delhi ───────────────────────────────────────────────────────────────
    ("New Delhi", "New Delhi", "Delhi", "110001", "metro"),
    ("Delhi", "Central Delhi", "Delhi", "110006", "metro"),
    ("Dwarka", "South West Delhi", "Delhi", "110075", "city"),
    ("Rohini", "North West Delhi", "Delhi", "110085", "city"),
    ("Saket", "South Delhi", "Delhi", "110017", "city"),
    ("Karol Bagh", "Central Delhi", "Delhi", "110005", "city"),
    ("Lajpat Nagar", "South Delhi", "Delhi", "110024", "city"),
    ("Pitampura", "North West Delhi", "Delhi", "110034", "city"),
    ("Janakpuri", "West Delhi", "Delhi", "110058", "city"),
    ("Shahdara", "Shahdara", "Delhi", "110032", "city"),

    # ── Jammu & Kashmir ─────────────────────────────────────────────────────
    ("Srinagar", "Srinagar", "Jammu and Kashmir", "190001", "city"),
    ("Jammu", "Jammu", "Jammu and Kashmir", "180001", "city"),
    ("Anantnag", "Anantnag", "Jammu and Kashmir", "192101", "town"),
    ("Baramulla", "Baramulla", "Jammu and Kashmir", "193101", "town"),
    ("Sopore", "Baramulla", "Jammu and Kashmir", "193201", "town"),
    ("Kathua", "Kathua", "Jammu and Kashmir", "184101", "town"),
    ("Udhampur", "Udhampur", "Jammu and Kashmir", "182101", "town"),
    ("Gulmarg", "Baramulla", "Jammu and Kashmir", "193403", "village"),
    ("Pahalgam", "Anantnag", "Jammu and Kashmir", "192126", "village"),

    # ── Ladakh ──────────────────────────────────────────────────────────────
    ("Leh", "Leh", "Ladakh", "194101", "city"),
    ("Kargil", "Kargil", "Ladakh", "194103", "town"),
    ("Nubra", "Leh", "Ladakh", "194401", "village"),

    # ── Puducherry ──────────────────────────────────────────────────────────
    ("Puducherry", "Puducherry", "Puducherry", "605001", "city"),
    ("Karaikal", "Karaikal", "Puducherry", "609602", "town"),
    ("Mahe", "Mahe", "Puducherry", "673310", "town"),
    ("Yanam", "Yanam", "Puducherry", "533464", "town"),

    # ── Chandigarh ──────────────────────────────────────────────────────────
    ("Chandigarh", "Chandigarh", "Chandigarh", "160001", "city"),

    # ── Andaman & Nicobar ───────────────────────────────────────────────────
    ("Port Blair", "South Andaman", "Andaman and Nicobar Islands", "744101", "city"),
    ("Car Nicobar", "Nicobar", "Andaman and Nicobar Islands", "744301", "town"),
    ("Havelock Island", "South Andaman", "Andaman and Nicobar Islands", "744211", "village"),

    # ── Lakshadweep ─────────────────────────────────────────────────────────
    ("Kavaratti", "Kavaratti", "Lakshadweep", "682555", "town"),
    ("Agatti", "Lakshadweep", "Lakshadweep", "682553", "village"),

    # ── Dadra & Nagar Haveli and Daman & Diu ────────────────────────────────
    ("Silvassa", "Dadra and Nagar Haveli", "Dadra and Nagar Haveli and Daman and Diu", "396230", "city"),
    ("Daman", "Daman", "Dadra and Nagar Haveli and Daman and Diu", "396210", "town"),
    ("Diu", "Diu", "Dadra and Nagar Haveli and Daman and Diu", "362520", "town"),
]


def esc(s: str) -> str:
    return s.replace("'", "''")


def main() -> None:
    seen = set()
    values = []
    for name, district, state, pin, typ in ROWS:
        key = (name.lower(), state.lower(), pin)
        if key in seen:
            continue
        seen.add(key)
        values.append(
            f"('{esc(name)}','{esc(district)}','{esc(state)}','{pin}','{typ}')"
        )

    sql = (
        "INSERT INTO locations (name, district, state, pin, type) VALUES\n"
        + ",\n".join(values)
        + "\nON CONFLICT DO NOTHING;"
    )
    with open("/tmp/locations.sql", "w", encoding="utf-8") as f:
        f.write(sql)
    print(f"{len(values)} rows, {len(sql)} bytes")


if __name__ == "__main__":
    main()
