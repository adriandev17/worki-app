from flask_sqlalchemy import SQLAlchemy
from datetime import datetime, timezone

db = SQLAlchemy()


class User(db.Model):
    __tablename__ = 'user'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), nullable=False)  # 'candidate' o 'company'
    bio_or_sector = db.Column(db.String(250), nullable=True)
    is_active = db.Column(db.Boolean(), default=True, nullable=False)

    # Perfil ampliado (Empresa y Estudiante)
    avatar_url = db.Column(db.String(300), nullable=True)  # Logo de empresa o avatar
    location = db.Column(db.String(120), nullable=True)    # Ciudad / País

    # Perfil académico (Estudiante)
    university = db.Column(db.String(150), nullable=True)
    career = db.Column(db.String(150), nullable=True)
    semester = db.Column(db.String(60), nullable=True)
    availability = db.Column(db.String(80), nullable=True)
    skills = db.Column(db.JSON, nullable=True)
    portfolio_url = db.Column(db.String(250), nullable=True)
    default_cv_url = db.Column(db.String(300), nullable=True)

    jobs_posted = db.relationship('Job', backref='company', lazy=True, cascade="all, delete-orphan")
    applications = db.relationship('Application', backref='candidate', lazy=True, cascade="all, delete-orphan")
    saved_jobs = db.relationship('SavedJob', backref='user', lazy=True, cascade="all, delete-orphan")

    def __repr__(self):
        return f'<User {self.email} ({self.role})>'

    def serialize(self):
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "bio_or_sector": self.bio_or_sector,
            "avatar_url": self.avatar_url,
            "location": self.location,
            "university": self.university,
            "career": self.career,
            "semester": self.semester,
            "availability": self.availability,
            "skills": self.skills or [],
            "portfolio_url": self.portfolio_url,
            "default_cv_url": self.default_cv_url,
            "is_active": self.is_active
        }

    def serialize_public_company(self):
        open_jobs = [job for job in self.jobs_posted if job.status == 'abierta']
        return {
            "id": self.id,
            "name": self.name,
            "bio_or_sector": self.bio_or_sector,
            "avatar_url": self.avatar_url,
            "location": self.location,
            "open_jobs_count": len(open_jobs)
        }


class Job(db.Model):
    __tablename__ = 'job'
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(120), nullable=False)
    description = db.Column(db.Text, nullable=False)  # Resumen del puesto
    responsibilities = db.Column(db.Text, nullable=True)
    required_qualifications = db.Column(db.Text, nullable=True)
    desirable_qualifications = db.Column(db.Text, nullable=True)
    benefits = db.Column(db.Text, nullable=True)
    modality = db.Column(db.String(50), nullable=False)
    location = db.Column(db.String(120), nullable=False)
    salary = db.Column(db.String(50), nullable=True)
    questions = db.Column(db.JSON, nullable=True)

    # Enfoque estudiantil y ciclo real de vacante
    schedule = db.Column(db.String(60), nullable=False, default='Medio tiempo', server_default='Medio tiempo')
    category = db.Column(db.String(80), nullable=False, default='Tecnología', server_default='Tecnología')
    no_experience_required = db.Column(db.Boolean(), nullable=False, default=True, server_default=db.text('true'))
    status = db.Column(db.String(20), nullable=False, default='abierta', server_default='abierta')

    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    company_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    applications = db.relationship('Application', backref='job', lazy=True, cascade="all, delete-orphan")
    saved_by = db.relationship('SavedJob', backref='job', lazy=True, cascade="all, delete-orphan")

    def __repr__(self):
        return f'<Job {self.title}>'

    def serialize(self):
        return {
            "id": self.id,
            "title": self.title,
            "description": self.description,
            "responsibilities": self.responsibilities,
            "required_qualifications": self.required_qualifications,
            "desirable_qualifications": self.desirable_qualifications,
            "benefits": self.benefits,
            "modality": self.modality,
            "schedule": self.schedule,
            "category": self.category,
            "no_experience_required": self.no_experience_required,
            "status": self.status,
            "location": self.location,
            "salary": self.salary,
            "questions": self.questions or [],
            "company_id": self.company_id,
            "company_name": self.company.name if self.company else None,
            "company_logo": self.company.avatar_url if self.company else None,
            "company_bio": self.company.bio_or_sector if self.company else None,
            "applicants_count": len(self.applications),
            "created_at": self.created_at.isoformat() if self.created_at else None
        }


class Application(db.Model):
    __tablename__ = 'application'
    id = db.Column(db.Integer, primary_key=True)
    cv_link = db.Column(db.String(300), nullable=False)
    message = db.Column(db.Text, nullable=True)
    answers = db.Column(db.JSON, nullable=True)
    status = db.Column(db.String(30), default='pendiente', nullable=False)
    company_feedback = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    job_id = db.Column(db.Integer, db.ForeignKey('job.id'), nullable=False)

    def __repr__(self):
        return f'<Application User:{self.user_id} -> Job:{self.job_id}>'

    def serialize(self):
        return {
            "id": self.id,
            "cv_link": self.cv_link,
            "message": self.message,
            "answers": self.answers or [],
            "status": self.status,
            "company_feedback": self.company_feedback,
            "user_id": self.user_id,
            "candidate_name": self.candidate.name if self.candidate else None,
            "candidate_email": self.candidate.email if self.candidate else None,
            "candidate_bio": self.candidate.bio_or_sector if self.candidate else None,
            "candidate_university": self.candidate.university if self.candidate else None,
            "candidate_career": self.candidate.career if self.candidate else None,
            "candidate_semester": self.candidate.semester if self.candidate else None,
            "candidate_availability": self.candidate.availability if self.candidate else None,
            "candidate_skills": (self.candidate.skills or []) if self.candidate else [],
            "candidate_portfolio_url": self.candidate.portfolio_url if self.candidate else None,
            "job_id": self.job_id,
            "job_title": self.job.title if self.job else None,
            "job_modality": self.job.modality if self.job else None,
            "job_schedule": self.job.schedule if self.job else None,
            "job_location": self.job.location if self.job else None,
            "company_name": self.job.company.name if self.job and self.job.company else None,
            "company_logo": self.job.company.avatar_url if self.job and self.job.company else None,
            "created_at": self.created_at.isoformat() if self.created_at else None
        }


class SavedJob(db.Model):
    __tablename__ = 'saved_job'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    job_id = db.Column(db.Integer, db.ForeignKey('job.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        db.UniqueConstraint('user_id', 'job_id', name='unique_user_saved_job'),
    )

    def serialize(self):
        return {
            "id": self.id,
            "job_id": self.job_id,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "job": self.job.serialize() if self.job else None
        }
