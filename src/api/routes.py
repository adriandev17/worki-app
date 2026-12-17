import json
import os
import uuid
import requests
from datetime import timedelta
from flask import request, jsonify, Blueprint
from api.models import db, User, Job, Application, SavedJob
from werkzeug.security import generate_password_hash, check_password_hash
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity, get_jwt

api = Blueprint('api', __name__)

VALID_MODALITIES = ["Presencial", "Remoto", "Híbrido"]
VALID_SCHEDULES = [
    "Medio tiempo",
    "Fines de semana",
    "Pasantía",
    "Flexible / Por horas",
    "Tiempo completo"
]
VALID_CATEGORIES = [
    "Tecnología",
    "Administración y Finanzas",
    "Diseño y Creatividad",
    "Atención al Cliente y Ventas",
    "Marketing",
    "Ingeniería",
    "Otros"
]
VALID_JOB_STATUSES = ["abierta", "cerrada"]
ALLOWED_IMAGE_EXTENSIONS = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp"
}


def upload_to_imagekit(file_bytes, filename, content_type, folder):
    imagekit_private_key = os.getenv("IMAGEKIT_PRIVATE_KEY")
    if not imagekit_private_key:
        return None, "Falta la clave privada de ImageKit en el archivo .env"

    try:
        upload_response = requests.post(
            "https://upload.imagekit.io/api/v1/files/upload",
            auth=(imagekit_private_key, ""),
            files={"file": (filename, file_bytes, content_type)},
            data={
                "fileName": filename,
                "folder": folder,
                "useUniqueFileName": "false"
            },
            timeout=20
        )

        if upload_response.status_code not in (200, 201):
            print("Error de ImageKit:", upload_response.status_code, upload_response.text)
            return None, "Error al subir el archivo a ImageKit"

        upload_data = upload_response.json()
        file_url = upload_data.get("url")
        if not file_url:
            print("Respuesta inesperada de ImageKit:", upload_data)
            return None, "ImageKit no devolvió la URL del archivo"

        return file_url, None
    except Exception as e:
        print("Error de conexión con ImageKit:", e)
        return None, "No se pudo conectar con el servicio de almacenamiento"


@api.route('/signup', methods=['POST'])
def create_user():
    body = request.get_json()

    if body is None:
        return jsonify({"msg": "Debes enviar datos en el cuerpo de la petición"}), 400

    email = (body.get("email") or "").strip().lower()
    password = body.get("password")
    name = (body.get("name") or "").strip()
    role = body.get("role")

    if not email or not password or not name or not role:
        return jsonify({"msg": "Faltan campos obligatorios (email, password, name, role)"}), 400

    if role not in ("candidate", "company"):
        return jsonify({"msg": "Rol inválido"}), 400

    existing_user = User.query.filter_by(email=email).first()
    if existing_user:
        return jsonify({"msg": "El correo ya está registrado en Worki"}), 400

    hashed_password = generate_password_hash(password)

    new_user = User(
        name=name,
        email=email,
        password=hashed_password,
        role=role,
        bio_or_sector=(body.get("bio_or_sector") or "").strip() or None,
        location=(body.get("location") or "").strip() or None
    )

    db.session.add(new_user)
    db.session.commit()

    return jsonify({"msg": "Usuario creado exitosamente", "user": new_user.serialize()}), 201


@api.route('/login', methods=['POST'])
def login_user():
    body = request.get_json()

    if body is None:
        return jsonify({"msg": "Debes enviar datos en el cuerpo de la petición"}), 400

    email = (body.get("email") or "").strip().lower()
    password = body.get("password")

    if not email or not password:
        return jsonify({"msg": "Faltan campos obligatorios (email, password)"}), 400

    user = User.query.filter_by(email=email).first()

    if user is None or not check_password_hash(user.password, password):
        return jsonify({"msg": "Correo o contraseña incorrectos"}), 401

    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={"role": user.role},
        expires_delta=timedelta(hours=12)
    )

    return jsonify({
        "msg": "Inicio de sesión exitoso",
        "token": access_token,
        "user": user.serialize()
    }), 200


@api.route('/jobs', methods=['POST'])
@jwt_required()
def create_job():
    current_user_id = int(get_jwt_identity())
    token_info = get_jwt()

    if token_info.get("role") != "company":
        return jsonify({"msg": "Acceso denegado: Solo las empresas pueden publicar vacantes"}), 403

    body = request.get_json()
    if body is None:
        return jsonify({"msg": "Debes enviar datos en el cuerpo de la petición"}), 400

    title = (body.get("title") or "").strip()
    description = (body.get("description") or "").strip()
    responsibilities = (body.get("responsibilities") or "").strip() or None
    required_qualifications = (body.get("required_qualifications") or "").strip() or None
    desirable_qualifications = (body.get("desirable_qualifications") or "").strip() or None
    benefits = (body.get("benefits") or "").strip() or None
    modality = (body.get("modality") or "").strip()
    schedule = (body.get("schedule") or "Medio tiempo").strip()
    category = (body.get("category") or "Tecnología").strip()
    no_experience_required = bool(body.get("no_experience_required", True))
    location = (body.get("location") or "").strip()
    salary = (body.get("salary") or "").strip() or None

    if not title or not description or not modality or not location:
        return jsonify({"msg": "Faltan campos obligatorios para la vacante"}), 400

    if modality not in VALID_MODALITIES:
        return jsonify({"msg": "Modalidad inválida. Usa: Presencial, Remoto o Híbrido"}), 400

    if schedule not in VALID_SCHEDULES:
        return jsonify({"msg": f"Jornada inválida. Usa: {', '.join(VALID_SCHEDULES)}"}), 400

    if category not in VALID_CATEGORIES:
        return jsonify({"msg": f"Categoría inválida. Usa: {', '.join(VALID_CATEGORIES)}"}), 400

    raw_questions = body.get("questions") or []
    if not isinstance(raw_questions, list):
        return jsonify({"msg": "El formato de las preguntas es inválido"}), 400

    clean_questions = [q.strip() for q in raw_questions if isinstance(q, str) and q.strip()][:5]

    new_job = Job(
        title=title,
        description=description,
        responsibilities=responsibilities,
        required_qualifications=required_qualifications,
        desirable_qualifications=desirable_qualifications,
        benefits=benefits,
        modality=modality,
        schedule=schedule,
        category=category,
        no_experience_required=no_experience_required,
        status="abierta",
        location=location,
        salary=salary,
        questions=clean_questions,
        company_id=current_user_id
    )

    db.session.add(new_job)
    db.session.commit()

    return jsonify({"msg": "Vacante publicada exitosamente", "job": new_job.serialize()}), 201


@api.route('/jobs', methods=['GET'])
@jwt_required(optional=True)
def get_all_jobs():
    current_user_id = get_jwt_identity()

    if current_user_id:
        token_info = get_jwt()
        if token_info.get("role") == "company":
            # La empresa ve todas sus vacantes (abiertas y cerradas) para poder gestionarlas
            jobs = Job.query.filter_by(company_id=int(current_user_id)).order_by(Job.created_at.desc()).all()
            return jsonify([job.serialize() for job in jobs]), 200

    # Estudiantes y visitantes ven únicamente vacantes abiertas
    jobs = Job.query.filter_by(status="abierta").order_by(Job.created_at.desc()).all()
    return jsonify([job.serialize() for job in jobs]), 200


@api.route('/jobs/<int:job_id>', methods=['GET'])
def get_job_detail(job_id):
    job = Job.query.get(job_id)
    if not job:
        return jsonify({"msg": "Vacante no encontrada"}), 404

    return jsonify(job.serialize()), 200


@api.route('/jobs/<int:job_id>', methods=['PUT'])
@jwt_required()
def update_job(job_id):
    current_user_id = int(get_jwt_identity())
    token_info = get_jwt()

    if token_info.get("role") != "company":
        return jsonify({"msg": "Acceso denegado: Solo las empresas pueden editar vacantes"}), 403

    job = Job.query.get(job_id)
    if not job:
        return jsonify({"msg": "Vacante no encontrada"}), 404

    if job.company_id != current_user_id:
        return jsonify({"msg": "No tienes permiso para editar esta vacante"}), 403

    body = request.get_json()
    if body is None:
        return jsonify({"msg": "Debes enviar los datos a actualizar"}), 400

    title = (body.get("title") or "").strip()
    description = (body.get("description") or "").strip()
    modality = (body.get("modality") or "").strip()
    location = (body.get("location") or "").strip()
    salary = (body.get("salary") or "").strip() or None

    if not title or not description or not modality or not location:
        return jsonify({"msg": "Título, resumen del puesto, modalidad y ubicación son obligatorios"}), 400

    if modality not in VALID_MODALITIES:
        return jsonify({"msg": "Modalidad inválida. Usa: Presencial, Remoto o Híbrido"}), 400

    if "schedule" in body:
        schedule = (body.get("schedule") or "").strip()
        if schedule not in VALID_SCHEDULES:
            return jsonify({"msg": f"Jornada inválida. Usa: {', '.join(VALID_SCHEDULES)}"}), 400
        job.schedule = schedule

    if "category" in body:
        category = (body.get("category") or "").strip()
        if category not in VALID_CATEGORIES:
            return jsonify({"msg": f"Categoría inválida. Usa: {', '.join(VALID_CATEGORIES)}"}), 400
        job.category = category

    if "no_experience_required" in body:
        job.no_experience_required = bool(body.get("no_experience_required"))

    if "status" in body:
        new_status = (body.get("status") or "").strip()
        if new_status not in VALID_JOB_STATUSES:
            return jsonify({"msg": "Estado de vacante inválido. Usa: abierta o cerrada"}), 400
        job.status = new_status

    if "responsibilities" in body:
        job.responsibilities = (body.get("responsibilities") or "").strip() or None
    if "required_qualifications" in body:
        job.required_qualifications = (body.get("required_qualifications") or "").strip() or None
    if "desirable_qualifications" in body:
        job.desirable_qualifications = (body.get("desirable_qualifications") or "").strip() or None
    if "benefits" in body:
        job.benefits = (body.get("benefits") or "").strip() or None

    if "questions" in body:
        raw_questions = body.get("questions") or []
        if not isinstance(raw_questions, list):
            return jsonify({"msg": "El formato de las preguntas es inválido"}), 400
        job.questions = [q.strip() for q in raw_questions if isinstance(q, str) and q.strip()][:5]

    job.title = title
    job.description = description
    job.modality = modality
    job.location = location
    job.salary = salary

    db.session.commit()

    return jsonify({"msg": "Vacante actualizada correctamente", "job": job.serialize()}), 200


@api.route('/jobs/<int:job_id>/status', methods=['PATCH'])
@jwt_required()
def toggle_job_status(job_id):
    current_user_id = int(get_jwt_identity())
    token_info = get_jwt()

    if token_info.get("role") != "company":
        return jsonify({"msg": "Acceso denegado: Solo las empresas pueden modificar vacantes"}), 403

    job = Job.query.get(job_id)
    if not job:
        return jsonify({"msg": "Vacante no encontrada"}), 404

    if job.company_id != current_user_id:
        return jsonify({"msg": "No tienes permiso para modificar esta vacante"}), 403

    body = request.get_json() or {}
    requested_status = body.get("status")

    if requested_status:
        if requested_status not in VALID_JOB_STATUSES:
            return jsonify({"msg": "Estado inválido. Usa: abierta o cerrada"}), 400
        job.status = requested_status
    else:
        job.status = "cerrada" if job.status == "abierta" else "abierta"

    db.session.commit()
    label = "abierta nuevamente" if job.status == "abierta" else "cerrada (pausada)"
    return jsonify({"msg": f"Vacante {label}", "job": job.serialize()}), 200


@api.route('/jobs/<int:job_id>', methods=['DELETE'])
@jwt_required()
def delete_job(job_id):
    current_user_id = int(get_jwt_identity())
    token_info = get_jwt()

    if token_info.get("role") != "company":
        return jsonify({"msg": "Acceso denegado: Solo las empresas pueden eliminar vacantes"}), 403

    job = Job.query.get(job_id)
    if not job:
        return jsonify({"msg": "Vacante no encontrada"}), 404

    if job.company_id != current_user_id:
        return jsonify({"msg": "No tienes permiso para eliminar esta vacante"}), 403

    db.session.delete(job)
    db.session.commit()

    return jsonify({"msg": "Vacante eliminada correctamente"}), 200


@api.route('/companies', methods=['GET'])
def get_active_companies():
    companies = User.query.filter_by(role="company", is_active=True).all()
    active_list = []
    for company in companies:
        info = company.serialize_public_company()
        if info["open_jobs_count"] > 0:
            active_list.append(info)

    active_list.sort(key=lambda c: c["open_jobs_count"], reverse=True)
    return jsonify(active_list), 200


@api.route('/companies/<int:company_id>', methods=['GET'])
def get_company_public_profile(company_id):
    company = User.query.filter_by(id=company_id, role="company").first()
    if not company:
        return jsonify({"msg": "Empresa no encontrada"}), 404

    open_jobs = Job.query.filter_by(
        company_id=company.id,
        status="abierta"
    ).order_by(Job.created_at.desc()).all()

    return jsonify({
        "company": company.serialize_public_company(),
        "jobs": [job.serialize() for job in open_jobs]
    }), 200


@api.route('/saved-jobs', methods=['GET'])
@jwt_required()
def get_saved_jobs():
    current_user_id = int(get_jwt_identity())
    token_info = get_jwt()

    if token_info.get("role") != "candidate":
        return jsonify({"msg": "Acceso denegado: Solo para estudiantes"}), 403

    saved = SavedJob.query.filter_by(user_id=current_user_id).order_by(SavedJob.created_at.desc()).all()
    return jsonify([item.serialize() for item in saved if item.job is not None]), 200


@api.route('/saved-jobs/<int:job_id>', methods=['POST'])
@jwt_required()
def toggle_saved_job(job_id):
    current_user_id = int(get_jwt_identity())
    token_info = get_jwt()

    if token_info.get("role") != "candidate":
        return jsonify({"msg": "Solo los estudiantes pueden guardar vacantes"}), 403

    job = Job.query.get(job_id)
    if not job:
        return jsonify({"msg": "Vacante no encontrada"}), 404

    existing = SavedJob.query.filter_by(user_id=current_user_id, job_id=job_id).first()
    if existing:
        db.session.delete(existing)
        db.session.commit()
        return jsonify({"msg": "Vacante quitada de favoritos", "saved": False, "job_id": job_id}), 200

    new_saved = SavedJob(user_id=current_user_id, job_id=job_id)
    db.session.add(new_saved)
    db.session.commit()
    return jsonify({"msg": "Vacante guardada en favoritos", "saved": True, "job_id": job_id}), 201


@api.route('/application', methods=['POST'])
@jwt_required()
def apply_to_job():
    current_user_id = int(get_jwt_identity())
    token_info = get_jwt()

    if token_info.get("role") != "candidate":
        return jsonify({"msg": "Solo los estudiantes pueden postularse a las vacantes"}), 403

    job_id = request.form.get("job_id")
    cv_file = request.files.get("cv_file")
    use_saved_cv = (request.form.get("use_saved_cv") or "").lower() == "true"
    answers_raw = request.form.get("answers")

    if not job_id:
        return jsonify({"msg": "Falta el ID de la vacante"}), 400

    try:
        job_id_int = int(job_id)
    except ValueError:
        return jsonify({"msg": "ID de vacante inválido"}), 400

    job = Job.query.get(job_id_int)
    if not job:
        return jsonify({"msg": "Vacante no encontrada"}), 404

    if job.status != "abierta":
        return jsonify({"msg": "Esta vacante ya está cerrada y no recibe nuevas postulaciones"}), 400

    existing_app = Application.query.filter_by(
        user_id=current_user_id, job_id=job_id_int
    ).first()
    if existing_app:
        return jsonify({"msg": "Ya te postulaste a esta vacante anteriormente"}), 400

    # Parsear y validar las respuestas del cuestionario si la vacante tiene preguntas
    parsed_answers = []
    if answers_raw:
        try:
            parsed_answers = json.loads(answers_raw)
            if not isinstance(parsed_answers, list):
                return jsonify({"msg": "El formato de las respuestas es inválido"}), 400
        except json.JSONDecodeError:
            return jsonify({"msg": "Error al procesar las respuestas del cuestionario"}), 400

    required_questions = job.questions or []
    if required_questions:
        if len(parsed_answers) < len(required_questions):
            return jsonify({"msg": "Debes responder todas las preguntas de la vacante"}), 400
        for item in parsed_answers:
            if not isinstance(item, dict) or not str(item.get("answer", "")).strip():
                return jsonify({"msg": "Ninguna respuesta del cuestionario puede quedar vacía"}), 400

    # Opción A: usar CV guardado en el perfil del estudiante (1-Click Apply)
    if use_saved_cv and (not cv_file or cv_file.filename == ""):
        user = User.query.get(current_user_id)
        if not user or not user.default_cv_url:
            return jsonify({"msg": "No tienes un CV guardado en tu perfil. Adjunta un archivo PDF."}), 400
        cv_url = user.default_cv_url
    else:
        # Opción B: subir un PDF nuevo para esta postulación
        if not cv_file or cv_file.filename == "":
            return jsonify({"msg": "Debes adjuntar tu currículum en PDF"}), 400

        if not cv_file.filename.lower().endswith(".pdf"):
            return jsonify({"msg": "Solo se permiten archivos en formato PDF"}), 400

        file_bytes = cv_file.read()
        if not file_bytes:
            return jsonify({"msg": "El archivo PDF está vacío"}), 400

        filename = f"cv_user{current_user_id}_job{job_id_int}_{uuid.uuid4().hex[:8]}.pdf"
        cv_url, upload_err = upload_to_imagekit(file_bytes, filename, "application/pdf", "/worki_cvs")
        if upload_err:
            return jsonify({"msg": upload_err}), 500

    new_application = Application(
        user_id=current_user_id,
        job_id=job_id_int,
        cv_link=cv_url,
        answers=parsed_answers
    )
    db.session.add(new_application)
    db.session.commit()

    return jsonify({"msg": "¡Postulación y CV enviados con éxito!", "cv_link": cv_url}), 201


@api.route('/company/applications', methods=['GET'])
@jwt_required()
def get_company_applications():
    current_user_id = int(get_jwt_identity())
    token_info = get_jwt()

    if token_info.get("role") != "company":
        return jsonify({"msg": "Acceso denegado: Solo para empresas"}), 403

    applications = Application.query.join(Job).filter(
        Job.company_id == current_user_id
    ).order_by(Application.created_at.desc()).all()

    return jsonify([app.serialize() for app in applications]), 200


@api.route('/application/<int:application_id>', methods=['PUT'])
@jwt_required()
def update_application_status(application_id):
    current_user_id = int(get_jwt_identity())
    token_info = get_jwt()

    if token_info.get("role") != "company":
        return jsonify({"msg": "Acceso denegado: Solo para empresas"}), 403

    application = Application.query.get(application_id)
    if not application:
        return jsonify({"msg": "Postulación no encontrada"}), 404

    if application.job.company_id != current_user_id:
        return jsonify({"msg": "No tienes permiso para modificar esta postulación"}), 403

    body = request.get_json()
    if body is None:
        return jsonify({"msg": "Debes enviar el nuevo estado"}), 400

    new_status = body.get("status")
    valid_statuses = ["pendiente", "revisado", "aceptado", "rechazado"]

    if new_status not in valid_statuses:
        return jsonify({"msg": f"Estado inválido. Usa uno de estos: {', '.join(valid_statuses)}"}), 400

    application.status = new_status
    if "company_feedback" in body:
        application.company_feedback = (body.get("company_feedback") or "").strip() or None

    db.session.commit()

    return jsonify({
        "msg": "Estado actualizado correctamente",
        "application": application.serialize()
    }), 200


@api.route('/student/applications', methods=['GET'])
@jwt_required()
def get_student_applications():
    current_user_id = int(get_jwt_identity())
    token_info = get_jwt()

    if token_info.get("role") != "candidate":
        return jsonify({"msg": "Acceso denegado: Solo para estudiantes"}), 403

    applications = Application.query.filter_by(
        user_id=current_user_id
    ).order_by(Application.created_at.desc()).all()

    return jsonify([app.serialize() for app in applications]), 200


@api.route('/me', methods=['GET'])
@jwt_required()
def get_current_user():
    current_user_id = int(get_jwt_identity())
    user = User.query.get(current_user_id)

    if not user:
        return jsonify({"msg": "Usuario no encontrado"}), 404

    return jsonify(user.serialize()), 200


@api.route('/me', methods=['PUT'])
@jwt_required()
def update_current_user():
    current_user_id = int(get_jwt_identity())
    user = User.query.get(current_user_id)

    if not user:
        return jsonify({"msg": "Usuario no encontrado"}), 404

    body = request.get_json()
    if body is None:
        return jsonify({"msg": "Debes enviar datos para actualizar"}), 400

    name = (body.get("name") or "").strip()
    bio_or_sector = (body.get("bio_or_sector") or "").strip() or None

    if not name:
        return jsonify({"msg": "El nombre no puede quedar vacío"}), 400

    if len(name) > 120:
        return jsonify({"msg": "El nombre no puede superar los 120 caracteres"}), 400

    if bio_or_sector and len(bio_or_sector) > 250:
        return jsonify({"msg": "La biografía o sector no puede superar los 250 caracteres"}), 400

    if "location" in body:
        user.location = (body.get("location") or "").strip()[:120] or None

    if user.role == "candidate":
        if "university" in body:
            user.university = (body.get("university") or "").strip()[:150] or None
        if "career" in body:
            user.career = (body.get("career") or "").strip()[:150] or None
        if "semester" in body:
            user.semester = (body.get("semester") or "").strip()[:60] or None
        if "availability" in body:
            user.availability = (body.get("availability") or "").strip()[:80] or None
        if "portfolio_url" in body:
            user.portfolio_url = (body.get("portfolio_url") or "").strip()[:250] or None
        if "skills" in body:
            raw_skills = body.get("skills") or []
            if not isinstance(raw_skills, list):
                return jsonify({"msg": "El formato de habilidades es inválido"}), 400
            clean_skills = []
            for skill in raw_skills:
                if isinstance(skill, str) and skill.strip():
                    item = skill.strip()[:40]
                    if item not in clean_skills:
                        clean_skills.append(item)
            user.skills = clean_skills[:12]

    # Cambio opcional de contraseña
    new_password = (body.get("new_password") or "").strip()
    current_password = (body.get("current_password") or "").strip()

    if new_password:
        if not current_password:
            return jsonify({"msg": "Debes ingresar tu contraseña actual para cambiarla"}), 400
        if not check_password_hash(user.password, current_password):
            return jsonify({"msg": "La contraseña actual es incorrecta"}), 401
        if len(new_password) < 6:
            return jsonify({"msg": "La nueva contraseña debe tener al menos 6 caracteres"}), 400
        user.password = generate_password_hash(new_password)

    user.name = name
    user.bio_or_sector = bio_or_sector
    db.session.commit()

    return jsonify({
        "msg": "Perfil actualizado correctamente",
        "user": user.serialize()
    }), 200


@api.route('/me/avatar', methods=['POST'])
@jwt_required()
def upload_user_avatar():
    current_user_id = int(get_jwt_identity())
    user = User.query.get(current_user_id)

    if not user:
        return jsonify({"msg": "Usuario no encontrado"}), 404

    image_file = request.files.get("avatar")
    if not image_file or image_file.filename == "":
        return jsonify({"msg": "Debes seleccionar una imagen (PNG, JPG o WEBP)"}), 400

    ext = os.path.splitext(image_file.filename.lower())[1]
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        return jsonify({"msg": "Formato no permitido. Usa PNG, JPG o WEBP"}), 400

    file_bytes = image_file.read()
    if not file_bytes:
        return jsonify({"msg": "El archivo de imagen está vacío"}), 400

    if len(file_bytes) > 3 * 1024 * 1024:
        return jsonify({"msg": "La imagen no puede superar los 3 MB"}), 400

    filename = f"avatar_user{current_user_id}_{uuid.uuid4().hex[:8]}{ext}"
    image_url, upload_err = upload_to_imagekit(
        file_bytes, filename, ALLOWED_IMAGE_EXTENSIONS[ext], "/worki_avatars"
    )
    if upload_err:
        return jsonify({"msg": upload_err}), 500

    user.avatar_url = image_url
    db.session.commit()

    return jsonify({
        "msg": "Imagen actualizada correctamente",
        "avatar_url": image_url,
        "user": user.serialize()
    }), 200


@api.route('/me/cv', methods=['POST'])
@jwt_required()
def upload_default_cv():
    current_user_id = int(get_jwt_identity())
    token_info = get_jwt()

    if token_info.get("role") != "candidate":
        return jsonify({"msg": "Solo los estudiantes pueden guardar un CV predeterminado"}), 403

    user = User.query.get(current_user_id)
    if not user:
        return jsonify({"msg": "Usuario no encontrado"}), 404

    cv_file = request.files.get("cv_file")
    if not cv_file or cv_file.filename == "":
        return jsonify({"msg": "Debes adjuntar tu currículum en PDF"}), 400

    if not cv_file.filename.lower().endswith(".pdf"):
        return jsonify({"msg": "Solo se permiten archivos en formato PDF"}), 400

    file_bytes = cv_file.read()
    if not file_bytes:
        return jsonify({"msg": "El archivo PDF está vacío"}), 400

    filename = f"default_cv_user{current_user_id}_{uuid.uuid4().hex[:8]}.pdf"
    cv_url, upload_err = upload_to_imagekit(file_bytes, filename, "application/pdf", "/worki_cvs")
    if upload_err:
        return jsonify({"msg": upload_err}), 500

    user.default_cv_url = cv_url
    db.session.commit()

    return jsonify({
        "msg": "CV guardado en tu perfil con éxito",
        "default_cv_url": cv_url,
        "user": user.serialize()
    }), 200
