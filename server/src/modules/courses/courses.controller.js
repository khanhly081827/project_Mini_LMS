const coursesService = require('./courses.service');
const { isValidCourseStatus, isPositiveInt, toMySQLDateTime } = require('../../utils/validators');

const DEFAULT_THUMBNAIL = 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=800&auto=format&fit=crop&q=60';

/**
 * Lấy danh sách khóa học công khai (có hỗ trợ tìm kiếm ?search=)
 */
async function getCourses(req, res, next) {
  try {
    const search = req.query.search || '';
    const studentId = req.user && req.user.role === 'STUDENT' ? req.user.id : null;
    const courses = await coursesService.getAllCourses({ search, studentId });

    return res.status(200).json({
      success: true,
      message: 'Lấy danh sách khóa học thành công',
      data: courses
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Lấy danh sách khóa học do giảng viên đang đăng nhập tạo
 */
async function getInstructorCourses(req, res, next) {
  try {
    const courses = await coursesService.getCoursesByInstructor(req.user.id);
    return res.status(200).json({
      success: true,
      message: 'Lấy danh sách khóa học của giảng viên thành công',
      data: courses
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Lấy danh sách khóa học sinh viên đã đăng ký
 */
async function getStudentCourses(req, res, next) {
  try {
    const courses = await coursesService.getEnrolledCoursesByStudent(req.user.id);
    return res.status(200).json({
      success: true,
      message: 'Lấy danh sách khóa học đã đăng ký thành công',
      data: courses
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Lấy chi tiết khóa học kèm chương, bài giảng, bài tập
 */
async function getCourseDetail(req, res, next) {
  try {
    const { id } = req.params;
    if (!isPositiveInt(id)) {
      return res.status(400).json({
        success: false,
        message: 'Mã khóa học không hợp lệ'
      });
    }

    const course = await coursesService.findCourseDetailById(Number(id), req.user);
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy thông tin khóa học'
      });
    }

    // Nếu khóa học là bản nháp, chỉ giảng viên sở hữu mới xem được
    if (course.status === 'DRAFT' && (!req.user || req.user.role !== 'INSTRUCTOR' || req.user.id !== course.instructor_id)) {
      return res.status(403).json({
        success: false,
        message: 'Khóa học này chưa được xuất bản'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Lấy thông tin chi tiết khóa học thành công',
      data: course
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Tạo khóa học mới (mặc định PUBLISHED để sinh viên thấy ngay)
 */
async function createCourse(req, res, next) {
  try {
    const { title, description, thumbnailUrl, status } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập tên khóa học'
      });
    }

    const courseStatus = status ? String(status).toUpperCase() : 'PUBLISHED';
    if (!isValidCourseStatus(courseStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Trạng thái khóa học không hợp lệ (chỉ chấp nhận PUBLISHED hoặc DRAFT)'
      });
    }

    const courseId = await coursesService.createCourse({
      instructorId: req.user.id,
      title: title.trim(),
      description: description ? description.trim() : '',
      thumbnailUrl: thumbnailUrl && thumbnailUrl.trim() ? thumbnailUrl.trim() : DEFAULT_THUMBNAIL,
      status: courseStatus
    });

    const created = await coursesService.findCourseDetailById(courseId, req.user);

    return res.status(201).json({
      success: true,
      message: 'Tạo khóa học mới thành công',
      data: {
        ...created,
        module_count: 0,
        lesson_count: 0,
        assignment_count: 0,
        student_count: 0
      }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Cập nhật thông tin khóa học (Giảng viên sở hữu)
 */
async function updateCourse(req, res, next) {
  try {
    const { id } = req.params;
    const { title, description, thumbnailUrl, status } = req.body;

    if (!isPositiveInt(id)) {
      return res.status(400).json({
        success: false,
        message: 'Mã khóa học không hợp lệ'
      });
    }

    const existing = await coursesService.findCourseById(Number(id));
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy khóa học'
      });
    }

    if (existing.instructor_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền chỉnh sửa khóa học của giảng viên khác'
      });
    }

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Tên khóa học không được để trống'
      });
    }

    const courseStatus = status ? String(status).toUpperCase() : existing.status;
    if (!isValidCourseStatus(courseStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Trạng thái khóa học không hợp lệ'
      });
    }

    const nextThumb = thumbnailUrl !== undefined
      ? (thumbnailUrl && thumbnailUrl.trim() ? thumbnailUrl.trim() : DEFAULT_THUMBNAIL)
      : existing.thumbnail_url;

    await coursesService.updateCourse({
      courseId: Number(id),
      title: title.trim(),
      description: description !== undefined ? String(description).trim() : existing.description,
      thumbnailUrl: nextThumb,
      status: courseStatus
    });

    const updated = await coursesService.findCourseDetailById(Number(id), req.user);

    return res.status(200).json({
      success: true,
      message: 'Cập nhật khóa học thành công',
      data: updated
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Xóa khóa học (Giảng viên sở hữu)
 */
async function deleteCourse(req, res, next) {
  try {
    const { id } = req.params;
    if (!isPositiveInt(id)) {
      return res.status(400).json({
        success: false,
        message: 'Mã khóa học không hợp lệ'
      });
    }

    const existing = await coursesService.findCourseById(Number(id));
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy khóa học'
      });
    }

    if (existing.instructor_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền xóa khóa học của giảng viên khác'
      });
    }

    await coursesService.deleteCourse(Number(id));

    return res.status(200).json({
      success: true,
      message: 'Đã xóa khóa học thành công',
      data: { id: Number(id) }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Xem danh sách sinh viên đã đăng ký khóa học (Giảng viên sở hữu)
 */
async function getCourseStudents(req, res, next) {
  try {
    const { id } = req.params;
    if (!isPositiveInt(id)) {
      return res.status(400).json({
        success: false,
        message: 'Mã khóa học không hợp lệ'
      });
    }

    const existing = await coursesService.findCourseById(Number(id));
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy khóa học'
      });
    }

    if (existing.instructor_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền xem danh sách sinh viên của khóa học này'
      });
    }

    const students = await coursesService.getEnrolledStudentsByCourse(Number(id));
    return res.status(200).json({
      success: true,
      message: 'Lấy danh sách sinh viên đã đăng ký thành công',
      data: students
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Sinh viên đăng ký khóa học
 */
async function enrollCourse(req, res, next) {
  try {
    const { id } = req.params;
    if (!isPositiveInt(id)) {
      return res.status(400).json({
        success: false,
        message: 'Mã khóa học không hợp lệ'
      });
    }

    const course = await coursesService.findCourseById(Number(id));
    if (!course || course.status !== 'PUBLISHED') {
      return res.status(404).json({
        success: false,
        message: 'Khóa học không tồn tại hoặc chưa mở đăng ký'
      });
    }

    const result = await coursesService.enrollStudent({
      studentId: req.user.id,
      courseId: Number(id)
    });

    return res.status(result.alreadyEnrolled ? 200 : 201).json({
      success: true,
      message: result.alreadyEnrolled
        ? 'Bạn đã đăng ký khóa học này rồi'
        : 'Đăng ký khóa học thành công!',
      data: { enrollmentId: result.id, courseId: Number(id), alreadyEnrolled: result.alreadyEnrolled }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Sinh viên hủy đăng ký khóa học
 */
async function unenrollCourse(req, res, next) {
  try {
    const { id } = req.params;
    if (!isPositiveInt(id)) {
      return res.status(400).json({
        success: false,
        message: 'Mã khóa học không hợp lệ'
      });
    }

    const deleted = await coursesService.unenrollStudent({
      studentId: req.user.id,
      courseId: Number(id)
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: 'Bạn chưa đăng ký khóa học này'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Đã hủy đăng ký khóa học thành công',
      data: { courseId: Number(id) }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Cấp dữ liệu chứng chỉ hoàn thành khóa học (khi đạt 100%)
 */
async function getCertificate(req, res, next) {
  try {
    const { id } = req.params;
    if (!isPositiveInt(id)) {
      return res.status(400).json({
        success: false,
        message: 'Mã khóa học không hợp lệ'
      });
    }

    const cert = await coursesService.getCertificateData({
      courseId: Number(id),
      studentId: req.user.id
    });

    if (!cert) {
      return res.status(404).json({
        success: false,
        message: 'Bạn chưa đăng ký khóa học này'
      });
    }

    const totalLessons = Number(cert.total_lessons) || 0;
    const completedLessons = Number(cert.completed_lessons) || 0;

    if (totalLessons === 0 || completedLessons < totalLessons) {
      return res.status(400).json({
        success: false,
        message: `Bạn cần hoàn thành 100% bài học để nhận chứng chỉ (hiện tại: ${completedLessons}/${totalLessons} bài)`
      });
    }

    const code = `MLMS-${cert.course_id}-${cert.student_id}-${new Date(cert.completed_at || Date.now()).getFullYear()}`;

    return res.status(200).json({
      success: true,
      message: 'Lấy chứng chỉ hoàn thành khóa học thành công',
      data: {
        certificate_code: code,
        student_name: cert.student_name,
        student_email: cert.student_email,
        course_title: cert.course_title,
        instructor_name: cert.instructor_name,
        total_lessons: totalLessons,
        completed_lessons: completedLessons,
        completed_at: cert.completed_at || new Date().toISOString()
      }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Thêm chương mục mới cho khóa học (Giảng viên)
 */
async function addModule(req, res, next) {
  try {
    const { id: courseId } = req.params;
    const { title, orderIndex } = req.body;

    if (!isPositiveInt(courseId)) {
      return res.status(400).json({
        success: false,
        message: 'Mã khóa học không hợp lệ'
      });
    }

    const course = await coursesService.findCourseById(Number(courseId));
    if (!course) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy khóa học'
      });
    }

    if (course.instructor_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền thêm chương cho khóa học này'
      });
    }

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập tên chương mục'
      });
    }

    const moduleId = await coursesService.createModule({
      courseId: Number(courseId),
      title: title.trim(),
      orderIndex: Number(orderIndex) || 1
    });

    return res.status(201).json({
      success: true,
      message: 'Thêm chương mục thành công',
      data: { id: moduleId, moduleId, course_id: Number(courseId), title: title.trim(), order_index: Number(orderIndex) || 1, lessons: [] }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Sửa chương mục
 */
async function updateModule(req, res, next) {
  try {
    const { moduleId } = req.params;
    const { title, orderIndex } = req.body;

    if (!isPositiveInt(moduleId)) {
      return res.status(400).json({
        success: false,
        message: 'Mã chương mục không hợp lệ'
      });
    }

    const existing = await coursesService.findModuleWithOwner(Number(moduleId));
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy chương mục'
      });
    }

    if (existing.instructor_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền sửa chương mục này'
      });
    }

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập tên chương mục'
      });
    }

    await coursesService.updateModule({
      moduleId: Number(moduleId),
      title: title.trim(),
      orderIndex: Number(orderIndex) || existing.order_index
    });

    return res.status(200).json({
      success: true,
      message: 'Cập nhật chương mục thành công',
      data: { id: Number(moduleId), title: title.trim(), order_index: Number(orderIndex) || existing.order_index }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Xóa chương mục
 */
async function deleteModule(req, res, next) {
  try {
    const { moduleId } = req.params;
    if (!isPositiveInt(moduleId)) {
      return res.status(400).json({
        success: false,
        message: 'Mã chương mục không hợp lệ'
      });
    }

    const existing = await coursesService.findModuleWithOwner(Number(moduleId));
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy chương mục'
      });
    }

    if (existing.instructor_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền xóa chương mục này'
      });
    }

    await coursesService.deleteModule(Number(moduleId));
    return res.status(200).json({
      success: true,
      message: 'Đã xóa chương mục thành công',
      data: { id: Number(moduleId) }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Thêm bài học mới vào chương (Giảng viên)
 */
async function addLesson(req, res, next) {
  try {
    const { moduleId, title, content, videoUrl, orderIndex } = req.body;

    if (!isPositiveInt(moduleId) || !title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn chương và nhập tiêu đề bài giảng'
      });
    }

    const mod = await coursesService.findModuleWithOwner(Number(moduleId));
    if (!mod) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy chương mục được chọn'
      });
    }

    if (mod.instructor_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền thêm bài giảng vào chương này'
      });
    }

    const lessonId = await coursesService.createLesson({
      moduleId: Number(moduleId),
      title: title.trim(),
      content: content ? content.trim() : '',
      videoUrl: videoUrl ? videoUrl.trim() : null,
      orderIndex: Number(orderIndex) || 1
    });

    return res.status(201).json({
      success: true,
      message: 'Thêm bài giảng thành công',
      data: {
        id: lessonId,
        lessonId,
        module_id: Number(moduleId),
        title: title.trim(),
        content: content ? content.trim() : '',
        video_url: videoUrl ? videoUrl.trim() : null,
        order_index: Number(orderIndex) || 1,
        assignments: []
      }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Sửa bài giảng (Giảng viên)
 */
async function updateLesson(req, res, next) {
  try {
    const { lessonId } = req.params;
    const { moduleId, title, content, videoUrl, orderIndex } = req.body;

    if (!isPositiveInt(lessonId)) {
      return res.status(400).json({
        success: false,
        message: 'Mã bài giảng không hợp lệ'
      });
    }

    const existing = await coursesService.findLessonWithOwner(Number(lessonId));
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài giảng'
      });
    }

    if (existing.instructor_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền chỉnh sửa bài giảng này'
      });
    }

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Tiêu đề bài giảng không được để trống'
      });
    }

    const targetModuleId = moduleId ? Number(moduleId) : existing.module_id;
    if (targetModuleId !== existing.module_id) {
      const targetMod = await coursesService.findModuleWithOwner(targetModuleId);
      if (!targetMod || targetMod.instructor_id !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Chương mục đích không hợp lệ'
        });
      }
    }

    await coursesService.updateLesson({
      lessonId: Number(lessonId),
      moduleId: targetModuleId,
      title: title.trim(),
      content: content !== undefined ? String(content).trim() : existing.content,
      videoUrl: videoUrl !== undefined ? (videoUrl && videoUrl.trim() ? videoUrl.trim() : null) : existing.video_url,
      orderIndex: Number(orderIndex) || existing.order_index
    });

    return res.status(200).json({
      success: true,
      message: 'Cập nhật bài giảng thành công',
      data: {
        id: Number(lessonId),
        module_id: targetModuleId,
        title: title.trim(),
        content: content !== undefined ? String(content).trim() : existing.content,
        video_url: videoUrl !== undefined ? (videoUrl && videoUrl.trim() ? videoUrl.trim() : null) : existing.video_url,
        order_index: Number(orderIndex) || existing.order_index
      }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Xóa bài giảng (Giảng viên)
 */
async function deleteLesson(req, res, next) {
  try {
    const { lessonId } = req.params;
    if (!isPositiveInt(lessonId)) {
      return res.status(400).json({
        success: false,
        message: 'Mã bài giảng không hợp lệ'
      });
    }

    const existing = await coursesService.findLessonWithOwner(Number(lessonId));
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài giảng'
      });
    }

    if (existing.instructor_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền xóa bài giảng này'
      });
    }

    await coursesService.deleteLesson(Number(lessonId));
    return res.status(200).json({
      success: true,
      message: 'Đã xóa bài giảng thành công',
      data: { id: Number(lessonId) }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Thêm bài tập mới (Giảng viên)
 */
async function addAssignment(req, res, next) {
  try {
    const { lessonId, title, description, dueDate, maxScore } = req.body;

    if (!isPositiveInt(lessonId) || !title || !title.trim() || !dueDate) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng điền đầy đủ tiêu đề bài tập, bài học và hạn nộp'
      });
    }

    const lesson = await coursesService.findLessonWithOwner(Number(lessonId));
    if (!lesson) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài giảng được chọn'
      });
    }

    if (lesson.instructor_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền giao bài tập cho bài giảng này'
      });
    }

    const formattedDueDate = toMySQLDateTime(dueDate);
    if (!formattedDueDate) {
      return res.status(400).json({
        success: false,
        message: 'Hạn nộp bài tập không hợp lệ'
      });
    }

    const parsedMax = Number(maxScore) || 10;
    if (parsedMax <= 0 || parsedMax > 100) {
      return res.status(400).json({
        success: false,
        message: 'Thang điểm tối đa phải lớn hơn 0 và không quá 100'
      });
    }

    const assignmentId = await coursesService.createAssignment({
      lessonId: Number(lessonId),
      title: title.trim(),
      description: description ? description.trim() : '',
      dueDate: formattedDueDate,
      maxScore: parsedMax
    });

    return res.status(201).json({
      success: true,
      message: 'Tạo bài tập thành công',
      data: {
        id: assignmentId,
        assignmentId,
        lesson_id: Number(lessonId),
        title: title.trim(),
        description: description ? description.trim() : '',
        due_date: formattedDueDate,
        max_score: parsedMax,
        is_active: 1
      }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Sửa bài tập (Giảng viên)
 */
async function updateAssignment(req, res, next) {
  try {
    const { assignmentId } = req.params;
    const { lessonId, title, description, dueDate, maxScore, isActive } = req.body;

    if (!isPositiveInt(assignmentId)) {
      return res.status(400).json({
        success: false,
        message: 'Mã bài tập không hợp lệ'
      });
    }

    const existing = await coursesService.findAssignmentWithOwner(Number(assignmentId));
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài tập'
      });
    }

    if (existing.instructor_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền chỉnh sửa bài tập này'
      });
    }

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Tiêu đề bài tập không được để trống'
      });
    }

    const formattedDueDate = dueDate ? toMySQLDateTime(dueDate) : toMySQLDateTime(existing.due_date);
    if (!formattedDueDate) {
      return res.status(400).json({
        success: false,
        message: 'Hạn nộp bài tập không hợp lệ'
      });
    }

    const targetLessonId = lessonId ? Number(lessonId) : existing.lesson_id;
    if (targetLessonId !== existing.lesson_id) {
      const targetLesson = await coursesService.findLessonWithOwner(targetLessonId);
      if (!targetLesson || targetLesson.instructor_id !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Bài giảng đích không hợp lệ'
        });
      }
    }

    const parsedMax = maxScore !== undefined ? Number(maxScore) : Number(existing.max_score);

    await coursesService.updateAssignment({
      assignmentId: Number(assignmentId),
      lessonId: targetLessonId,
      title: title.trim(),
      description: description !== undefined ? String(description).trim() : existing.description,
      dueDate: formattedDueDate,
      maxScore: parsedMax,
      isActive: isActive !== undefined ? Boolean(isActive) : Boolean(existing.is_active)
    });

    return res.status(200).json({
      success: true,
      message: 'Cập nhật bài tập thành công',
      data: { id: Number(assignmentId) }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Xóa bài tập (Giảng viên)
 */
async function deleteAssignment(req, res, next) {
  try {
    const { assignmentId } = req.params;
    if (!isPositiveInt(assignmentId)) {
      return res.status(400).json({
        success: false,
        message: 'Mã bài tập không hợp lệ'
      });
    }

    const existing = await coursesService.findAssignmentWithOwner(Number(assignmentId));
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài tập'
      });
    }

    if (existing.instructor_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền xóa bài tập này'
      });
    }

    await coursesService.deleteAssignment(Number(assignmentId));
    return res.status(200).json({
      success: true,
      message: 'Đã xóa bài tập thành công',
      data: { id: Number(assignmentId) }
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Lấy danh sách bài nộp cần chấm của giảng viên
 */
async function getInstructorSubmissions(req, res, next) {
  try {
    const submissions = await coursesService.getSubmissionsForInstructor(req.user.id);
    return res.status(200).json({
      success: true,
      message: 'Lấy danh sách bài nộp thành công',
      data: submissions
    });
  } catch (error) {
    return next(error);
  }
}

/**
 * Chấm điểm bài nộp của sinh viên (Giảng viên sở hữu khóa học)
 */
async function gradeSubmission(req, res, next) {
  try {
    const { submissionId } = req.params;
    const { score, feedback } = req.body;

    if (!isPositiveInt(submissionId)) {
      return res.status(400).json({
        success: false,
        message: 'Mã bài nộp không hợp lệ'
      });
    }

    const submission = await coursesService.findSubmissionWithOwner(Number(submissionId));
    if (!submission) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy bài nộp để chấm điểm'
      });
    }

    if (submission.instructor_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Bạn không có quyền chấm bài nộp này'
      });
    }

    const maxScore = Number(submission.max_score) || 10;
    const parsedScore = parseFloat(score);
    if (score === undefined || score === null || isNaN(parsedScore) || parsedScore < 0 || parsedScore > maxScore) {
      return res.status(400).json({
        success: false,
        message: `Điểm số phải nằm trong khoảng từ 0 đến ${maxScore}`
      });
    }

    await coursesService.gradeSubmission({
      submissionId: Number(submissionId),
      score: parsedScore,
      feedback: feedback ? feedback.trim() : null
    });

    return res.status(200).json({
      success: true,
      message: 'Đã lưu điểm và nhận xét thành công',
      data: {
        submissionId: Number(submissionId),
        score: parsedScore,
        feedback: feedback ? feedback.trim() : null,
        graded_at: new Date().toISOString()
      }
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getCourses,
  getInstructorCourses,
  getStudentCourses,
  getCourseDetail,
  createCourse,
  updateCourse,
  deleteCourse,
  getCourseStudents,
  enrollCourse,
  unenrollCourse,
  getCertificate,
  addModule,
  updateModule,
  deleteModule,
  addLesson,
  updateLesson,
  deleteLesson,
  addAssignment,
  updateAssignment,
  deleteAssignment,
  getInstructorSubmissions,
  gradeSubmission
};
