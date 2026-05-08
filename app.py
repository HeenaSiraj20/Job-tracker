from flask import Flask, render_template, request, jsonify, redirect, url_for
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager, UserMixin, login_user, logout_user, login_required, current_user
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime

app = Flask(__name__)
app.config['SECRET_KEY'] = 'job-tracker-2026'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///jobs.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)
login_manager = LoginManager(app)
login_manager.login_view = 'login'

# User Model
class User(UserMixin, db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(100), unique=True, nullable=False)
    email = db.Column(db.String(100), unique=True, nullable=False)
    password = db.Column(db.String(200), nullable=False)
    jobs = db.relationship('Job', backref='user', lazy=True)

# Job Model
class Job(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    company = db.Column(db.String(200), nullable=False)
    role = db.Column(db.String(200), nullable=False)
    status = db.Column(db.String(50), default='Applied')
    date = db.Column(db.String(50), nullable=False)
    notes = db.Column(db.String(500), default='')
    salary = db.Column(db.String(100), default='')
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)

    def to_dict(self):
        return {
            'id': self.id,
            'company': self.company,
            'role': self.role,
            'status': self.status,
            'date': self.date,
            'notes': self.notes,
            'salary': self.salary
        }

@login_manager.user_loader
def load_user(user_id):
    return User.query.get(int(user_id))

with app.app_context():
    db.create_all()

@app.route('/')
@login_required
def index():
    return render_template('index.html', username=current_user.username)

@app.route('/signup', methods=['GET', 'POST'])
def signup():
    if request.method == 'POST':
        username = request.form.get('username')
        email = request.form.get('email')
        password = request.form.get('password')
        user = User.query.filter_by(email=email).first()
        if user:
            return render_template('signup.html', error='Email already exists!')
        new_user = User(
            username=username,
            email=email,
            password=generate_password_hash(password)
        )
        db.session.add(new_user)
        db.session.commit()
        return redirect(url_for('login'))
    return render_template('signup.html')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        email = request.form.get('email')
        password = request.form.get('password')
        user = User.query.filter_by(email=email).first()
        if not user or not check_password_hash(user.password, password):
            return render_template('login.html', error='Wrong email or password!')
        login_user(user)
        return redirect(url_for('index'))
    return render_template('login.html')

@app.route('/logout')
@login_required
def logout():
    logout_user()
    return redirect(url_for('login'))

@app.route('/jobs', methods=['GET'])
@login_required
def get_jobs():
    jobs = Job.query.filter_by(user_id=current_user.id).all()
    return jsonify([job.to_dict() for job in jobs])

@app.route('/jobs', methods=['POST'])
@login_required
def add_job():
    data = request.get_json()
    new_job = Job(
        company=data['company'],
        role=data['role'],
        status=data.get('status', 'Applied'),
        date=datetime.now().strftime('%Y-%m-%d'),
        notes=data.get('notes', ''),
        salary=data.get('salary', ''),
        user_id=current_user.id
    )
    db.session.add(new_job)
    db.session.commit()
    return jsonify(new_job.to_dict())

@app.route('/jobs/<int:job_id>', methods=['PUT'])
@login_required
def update_job(job_id):
    job = Job.query.get_or_404(job_id)
    data = request.get_json()
    job.status = data.get('status', job.status)
    job.notes = data.get('notes', job.notes)
    db.session.commit()
    return jsonify(job.to_dict())

@app.route('/jobs/<int:job_id>', methods=['DELETE'])
@login_required
def delete_job(job_id):
    job = Job.query.get_or_404(job_id)
    db.session.delete(job)
    db.session.commit()
    return jsonify({'message': 'Deleted'})

if __name__ == '__main__':
    app.run(debug=True)