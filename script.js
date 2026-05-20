// Base de données des soins et consultations
let consultations = [
    { id: 1, nom: "Consultation générale", prix: 15000, duree: "30 min", category: "Consultation", disponible: true },
    { id: 2, nom: "Consultation cardiologue", prix: 35000, duree: "45 min", category: "Spécialiste", disponible: true },
    { id: 3, nom: "Consultation pédiatre", prix: 20000, duree: "30 min", category: "Spécialiste", disponible: true },
    { id: 4, nom: "Analyse sanguine", prix: 12000, duree: "24h", category: "Laboratoire", disponible: true },
    { id: 5, nom: "Radiologie (Radio)", prix: 25000, duree: "1h", category: "Imagerie", disponible: true },
    { id: 6, nom: "Échographie", prix: 45000, duree: "1h", category: "Imagerie", disponible: true },
    { id: 7, nom: "Scanner", prix: 85000, duree: "2h", category: "Imagerie", disponible: true },
    { id: 8, nom: "IRM", prix: 120000, duree: "1h30", category: "Imagerie", disponible: true },
    { id: 9, nom: "Hospitalisation (jour)", prix: 50000, duree: "24h", category: "Hospitalisation", disponible: true },
    { id: 10, nom: "Soins infirmiers", prix: 8000, duree: "1h", category: "Soins", disponible: true }
];

let panierSoins = JSON.parse(localStorage.getItem('panier_sangano')) || [];
let patients = JSON.parse(localStorage.getItem('patients_sangano')) || [
    { id: 1, nom: "Robert", email: "robert@sangano.com", role: "admin", motDePasse: "admin123", telephone: "771234567" },
    { id: 2, nom: "Dr Marie", email: "marie@sangano.com", role: "medecin", motDePasse: "doctor123", telephone: "772345678" },
    { id: 3, nom: "Jean Dupont", email: "jean@email.com", role: "patient", motDePasse: "patient123", telephone: "773456789" }
];

let sessionUtilisateur = JSON.parse(sessionStorage.getItem('session_sangano')) || null;
let paiementsHistorique = JSON.parse(localStorage.getItem('paiements_sangano')) || [];

// Statistiques globales
let stats = JSON.parse(localStorage.getItem('stats_sangano')) || {
    totalRecettes: 0,
    nbPatients: 3,
    nbConsultations: 0,
    recettesMois: 0
};

// Sauvegarder le panier
function sauvegarderPanier() {
    localStorage.setItem('panier_sangano', JSON.stringify(panierSoins));
}

// Ajouter un soin au panier
function ajouterAuPanier(id) {
    const consultation = consultations.find(c => c.id === id);
    if (!consultation) return;
    
    if (!consultation.disponible) {
        afficherMessage("Ce service n'est pas disponible actuellement !", "error");
        return;
    }
    
    const existant = panierSoins.find(item => item.id === id);
    if (existant) {
        existant.quantite++;
    } else {
        panierSoins.push({ ...consultation, quantite: 1 });
    }
    sauvegarderPanier();
    afficherMessage(`${consultation.nom} ajouté à la facture !`, "success");
    if (typeof afficherPanier === 'function') afficherPanier();
    mettreAJourPanier();
}

// Retirer du panier
function retirerDuPanier(id) {
    panierSoins = panierSoins.filter(item => item.id !== id);
    sauvegarderPanier();
    afficherMessage("Soin retiré de la facture", "success");
    if (typeof afficherPanier === 'function') afficherPanier();
    mettreAJourPanier();
}

// Modifier quantité
function modifierQuantite(id, delta) {
    const item = panierSoins.find(i => i.id === id);
    if (item) {
        const nouvelleQuantite = item.quantite + delta;
        if (nouvelleQuantite <= 0) {
            retirerDuPanier(id);
        } else {
            item.quantite = nouvelleQuantite;
            sauvegarderPanier();
            if (typeof afficherPanier === 'function') afficherPanier();
            mettreAJourPanier();
        }
    }
}

// Calculer total
function calculerTotal() {
    return panierSoins.reduce((total, item) => total + (item.prix * item.quantite), 0);
}

// Calculer TVA médicale (7%)
function calculerTVA() {
    return calculerTotal() * 0.07;
}

// Calculer total avec TVA
function calculerTotalAvecTVA() {
    return calculerTotal() + calculerTVA();
}

// Afficher message
function afficherMessage(msg, type) {
    const container = document.querySelector('.container');
    if (!container) return;
    
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = msg;
    container.insertBefore(alertDiv, container.firstChild);
    
    setTimeout(() => alertDiv.remove(), 3000);
}

// Mettre à jour l'affichage du panier dans la navbar
function mettreAJourPanier() {
    const panierCount = document.getElementById('panier-count');
    if (panierCount) {
        const totalItems = panierSoins.reduce((sum, item) => sum + item.quantite, 0);
        panierCount.textContent = totalItems;
    }
}

// Traiter le paiement
function traiterPaiement(methode) {
    if (panierSoins.length === 0) {
        afficherMessage("Aucun soin sélectionné !", "error");
        return false;
    }
    
    const total = calculerTotalAvecTVA();
    const patient = sessionUtilisateur;
    
    if (!patient) {
        afficherMessage("Veuillez vous connecter pour payer", "error");
        return false;
    }
    
    // Enregistrer le paiement
    const paiement = {
        id: paiementsHistorique.length + 1,
        patientNom: patient.nom,
        patientEmail: patient.email,
        montant: total,
        methode: methode,
        date: new Date().toLocaleString(),
        soins: [...panierSoins]
    };
    
    paiementsHistorique.push(paiement);
    localStorage.setItem('paiements_sangano', JSON.stringify(paiementsHistorique));
    
    // Mettre à jour les stats
    stats.totalRecettes += total;
    stats.nbConsultations += panierSoins.length;
    stats.recettesMois += total;
    localStorage.setItem('stats_sangano', JSON.stringify(stats));
    
    afficherMessage(`Paiement de ${total} FCFA effectué avec succès !`, "success");
    
    // Vider le panier
    panierSoins = [];
    sauvegarderPanier();
    mettreAJourPanier();
    
    return true;
}

// Navigation
function naviguerVers(page) {
    window.location.href = page;
}

// Vérifier si admin
function estAdmin() {
    return sessionUtilisateur && sessionUtilisateur.role === "admin";
}

// Vérifier si médecin
function estMedecin() {
    return sessionUtilisateur && sessionUtilisateur.role === "medecin";
}

// Déconnexion
function deconnexion() {
    sessionStorage.removeItem('session_sangano');
    sessionUtilisateur = null;
    afficherMessage("Déconnecté avec succès", "success");
    setTimeout(() => naviguerVers('index.html'), 1000);
}

// Afficher les consultations sur la page
function afficherConsultations() {
    const grid = document.getElementById('consultations-grid');
    if (!grid) return;
    
    grid.innerHTML = '';
    consultations.forEach(consultation => {
        const card = document.createElement('div');
        card.className = 'consultation-card';
        card.innerHTML = `
            <span class="consultation-category">${consultation.category}</span>
            <h3>${consultation.nom}</h3>
            <p>⏱️ Durée: ${consultation.duree}</p>
            <p class="consultation-price">${consultation.prix.toLocaleString()} FCFA</p>
            <button class="btn" onclick="ajouterAuPanier(${consultation.id})">➕ Ajouter à la facture</button>
        `;
        grid.appendChild(card);
    });
}

// Afficher le panier
function afficherPanier() {
    const cartItems = document.getElementById('cart-items');
    const cartTotal = document.getElementById('cart-total');
    const cartTVA = document.getElementById('cart-tva');
    const cartGrandTotal = document.getElementById('cart-grand-total');
    
    if (!cartItems) return;
    
    if (panierSoins.length === 0) {
        cartItems.innerHTML = '<p style="text-align:center">Aucun soin dans la facture</p>';
        if (cartTotal) cartTotal.innerHTML = 'Total HT: 0 FCFA';
        if (cartTVA) cartTVA.innerHTML = 'TVA (7%): 0 FCFA';
        if (cartGrandTotal) cartGrandTotal.innerHTML = 'Total TTC: 0 FCFA';
        return;
    }
    
    cartItems.innerHTML = '';
    panierSoins.forEach(item => {
        const div = document.createElement('div');
        div.className = 'cart-item';
        div.innerHTML = `
            <div style="flex:2">
                <strong>${item.nom}</strong><br>
                <small>${item.prix.toLocaleString()} FCFA</small>
            </div>
            <div style="flex:1; text-align:center">
                <button class="btn" onclick="modifierQuantite(${item.id}, -1)" style="padding:0.3rem 0.8rem">-</button>
                <span style="margin:0 0.8rem">${item.quantite}</span>
                <button class="btn" onclick="modifierQuantite(${item.id}, 1)" style="padding:0.3rem 0.8rem">+</button>
            </div>
            <div style="flex:1; text-align:right">
                <strong>${(item.prix * item.quantite).toLocaleString()} FCFA</strong><br>
                <button class="btn btn-danger" onclick="retirerDuPanier(${item.id})" style="padding:0.2rem 0.5rem; font-size:0.7rem">🗑 Supprimer</button>
            </div>
        `;
        cartItems.appendChild(div);
    });
    
    const totalHT = calculerTotal();
    const tva = calculerTVA();
    const totalTTC = calculerTotalAvecTVA();
    
    if (cartTotal) cartTotal.innerHTML = `💰 Total HT: ${totalHT.toLocaleString()} FCFA`;
    if (cartTVA) cartTVA.innerHTML = `📊 TVA (7%): ${tva.toLocaleString()} FCFA`;
    if (cartGrandTotal) cartGrandTotal.innerHTML = `💵 Total à payer: ${totalTTC.toLocaleString()} FCFA`;
}

// Initialisation
document.addEventListener('DOMContentLoaded', function() {
    // Mettre à jour l'affichage de la session
    const sessionSpan = document.getElementById('session-user');
    if (sessionSpan && sessionUtilisateur) {
        sessionSpan.textContent = `👤 ${sessionUtilisateur.nom} (${sessionUtilisateur.role})`;
    }
    
    const deconnexionBtn = document.getElementById('btn-deconnexion');
    if (deconnexionBtn) {
        deconnexionBtn.addEventListener('click', deconnexion);
    }
    
    mettreAJourPanier();
    
    // Page connexion
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            
            const user = patients.find(u => u.email === email && u.motDePasse === password);
            if (user) {
                sessionUtilisateur = user;
                sessionStorage.setItem('session_sangano', JSON.stringify(user));
                afficherMessage(`Bienvenue ${user.nom} !`, "success");
                setTimeout(() => naviguerVers('index.html'), 1000);
            } else {
                afficherMessage("Email ou mot de passe incorrect", "error");
            }
        });
    }
    
    // Page consultations
    if (window.location.pathname.includes('consultations.html')) {
        afficherConsultations();
    }
    
    // Page panier
    if (window.location.pathname.includes('panier-soins.html')) {
        afficherPanier();
    }
    
    // Page paiement
    const paiementBtn = document.getElementById('btn-paiement');
    if (paiementBtn) {
        paiementBtn.addEventListener('click', function() {
            const methode = document.getElementById('methode-paiement')?.value || 'Espèces';
            if (traiterPaiement(methode)) {
                setTimeout(() => naviguerVers('facture.html'), 1500);
            }
        });
    }
    
    // Page facture
    if (window.location.pathname.includes('facture.html')) {
        afficherDerniereFacture();
    }
    
    // Contact form
    const contactForm = document.getElementById('contact-form');
    if (contactForm) {
        contactForm.addEventListener('submit', function(e) {
            e.preventDefault();
            afficherMessage("Message envoyé ! L'hôpital vous répondra dans 24h.", "success");
            contactForm.reset();
        });
    }
});

// Afficher la dernière facture
function afficherDerniereFacture() {
    const factureDiv = document.getElementById('facture-details');
    if (!factureDiv) return;
    
    const dernierPaiement = paiementsHistorique[paiementsHistorique.length - 1];
    
    if (!dernierPaiement || panierSoins.length === 0 || paiementsHistorique.length === 0) {
        factureDiv.innerHTML = '<p class="alert alert-info">Aucune facture récente. Veuillez d\'abord effectuer un paiement.</p>';
        return;
    }
    
    const date = new Date().toLocaleString();
    
    factureDiv.innerHTML = `
        <div style="text-align:center; margin-bottom:2rem">
            <h2>🏥 HÔPITAL PRIVÉ SANGANO</h2>
            <p>N° Facture: ${dernierPaiement.id}</p>
            <p>Date: ${dernierPaiement.date}</p>
            <p>Patient: ${dernierPaiement.patientNom}</p>
        </div>
        <table class="admin-table">
            <thead>
                <tr><th>Service</th><th>Quantité</th><th>Prix unitaire</th><th>Total</th></tr>
            </thead>
            <tbody>
                ${dernierPaiement.soins.map(item => `
                    <tr>
                        <td>${item.nom}</td>
                        <td>${item.quantite}</td>
                        <td>${item.prix.toLocaleString()} FCFA</td>
                        <td>${(item.prix * item.quantite).toLocaleString()} FCFA</td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
        <div style="margin-top:1rem; text-align:right">
            <p>Total HT: ${(dernierPaiement.montant / 1.07).toLocaleString()} FCFA</p>
            <p>TVA (7%): ${(dernierPaiement.montant - (dernierPaiement.montant / 1.07)).toLocaleString()} FCFA</p>
            <h3>Total TTC: ${dernierPaiement.montant.toLocaleString()} FCFA</h3>
            <p>Méthode de paiement: ${dernierPaiement.methode}</p>
        </div>
        <div style="text-align:center; margin-top:2rem">
            <p>Merci pour votre confiance !</p>
            <p>📞 Contact: +225 01 23 45 67</p>
        </div>
    `;
}