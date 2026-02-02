const roles = {
  admin : 'admin',
  boutique : 'boutique',
  acheteur : 'acheteur'
}

// const ROLES = [ role.admin , role.boutique, role.acheteur ]

function validateUser(user, isUpdate = false) {
  const errors = []

  if (!isUpdate) {
    if (!user.email || user.email === '') {
      errors.push("L'adresse e-mail est requise.")
    }
    if (!user.password || user.password === '') {
      errors.push("Le mot de passe est requis.")
    }
    if (!user.name || user.name === '') {
      errors.push("Le nom est requis.")
    }
  }

  if (user.email !== undefined) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(user.email)) {
      errors.push('Adresse e-mail invalide')
    }
  }

  if (user.password !== undefined && user.password.length < 6) {
    errors.push("Le mot de passe doit comporter au moins 6 caractères.")
  }

  if (user.role !== undefined && !ROLES.includes(user.role)) {
    errors.push(`Le rôle doit être l'un des suivants: ${ROLES.join(', ')}`)
  }

  return errors
}

function validateLogin(credentials) {
  const errors = []

  if (!credentials.email || credentials.email === '') {
    errors.push("L'adresse e-mail est requise.")
  }
  if (!credentials.password || credentials.password === '') {
    errors.push("Le mot de passe est requis.")
  }

  return errors
}

module.exports = {
  validateUser,
  validateLogin,
  roles
}
